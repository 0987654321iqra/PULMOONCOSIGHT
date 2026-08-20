import os
import sys
import json
import zipfile
import tempfile
import cv2
import numpy as np
import torch
from torchvision import transforms

from config import BATCH_SIZE
from preprocessing import process_dicom_file, crop_lung_region, apply_lung_window
from segmentation import segment_with_unet_batch
from models import get_models

def run_pipeline(input_path, output_dir, unet_model, clf_model, device):
    os.makedirs(output_dir, exist_ok=True)

    if input_path.endswith(".zip"):
        extract_dir = tempfile.mkdtemp()
        with zipfile.ZipFile(input_path, 'r') as z:
            z.extractall(extract_dir)
        search_dir = extract_dir
    else:
        search_dir = input_path

    dcm_files = []
    for root, _, files in os.walk(search_dir):
        for f in files:
            if f.lower().endswith(".dcm") or "." not in f:
                dcm_files.append(os.path.join(root, f))
    dcm_files = sorted(dcm_files)
    print(f"\n{'='*40}")
    print(f"Total DICOM files found: {len(dcm_files)}")
    print(f"{'='*40}")

    is_onnx = hasattr(clf_model, 'run')

    results = {
        "total": len(dcm_files),
        "kept": 0, "discarded_small": 0,
        "discarded_non_lung_series": 0, "errors": 0,
        "patient_name": "Unknown", "patient_id": "Unknown",
        "class_counts": {"Benign": 0, "Malignant": 0, "Normal": 0},
        "final_prediction": "Unknown", "prediction_confidence": {},
        "dcm_paths": {}, "slices": [], "unique_series": []
    }

    all_imgs, all_names, all_patients, all_paths = [], [], [], []
    unique_series = set()

    # Step 1: Load + filter
    for dcm_path in dcm_files:
        try:
            img, p_name, p_id, is_lung, desc = process_dicom_file(dcm_path)
            if img is None:  # skipped series
                print(f"  ✗ Skipped: {desc}")
                continue
            if desc:
                unique_series.add(desc)
            fname = os.path.splitext(os.path.basename(dcm_path))[0]
            all_imgs.append(img)
            all_names.append(fname)
            all_patients.append((p_name, p_id, is_lung))
            all_paths.append(dcm_path)
        except Exception as e:
            results["errors"] += 1
            print(f"  ✗ Error reading {os.path.basename(dcm_path)}: {e}")

    print(f"\nUnique series found:")
    for s in unique_series:
        print(f"  → {s}")
    print(f"Total loaded: {len(all_imgs)} images")

    results["unique_series"] = list(unique_series)
    if not all_imgs:
        return results

    results["patient_name"] = all_patients[0][0]
    results["patient_id"] = all_patients[0][1]
    print(f"Patient: {results['patient_name']} | ID: {results['patient_id']}")

    # Filter lung series
    has_lung_series = any(p[2] for p in all_patients)
    if has_lung_series:
        filtered = [(img, name, path) for img, name, pat, path in
                    zip(all_imgs, all_names, all_patients, all_paths) if pat[2]]
        results["discarded_non_lung_series"] = len(all_imgs) - len(filtered)
        all_imgs = [x[0] for x in filtered]
        all_names = [x[1] for x in filtered]
        all_paths = [x[2] for x in filtered]

    print(f"\nAfter lung series filtering: {len(all_imgs)} slices selected")
    print(f"Discarded (non-lung): {results['discarded_non_lung_series']}")

    # # Sampling - har 5th slice
    # all_imgs = all_imgs[::5]
    # all_names = all_names[::5]
    # all_paths = all_paths[::5]
    # print(f"After sampling (1 in 5): {len(all_imgs)} slices")

    if not all_imgs:
        results["final_prediction"] = "Unknown"
        return results

    # Step 2: U-Net Segmentation (NO CROPPING - only masking)
    print(f"\nRunning U-Net segmentation...")
    valid_imgs, valid_names = [], []
    
    for i in range(0, len(all_imgs), BATCH_SIZE):
        chunk_imgs = all_imgs[i:i+BATCH_SIZE]
        chunk_names = all_names[i:i+BATCH_SIZE]
        chunk_paths = all_paths[i:i+BATCH_SIZE]

        masks = segment_with_unet_batch(chunk_imgs, unet_model)
        
        for j, mask in enumerate(masks):
            lung_area = np.sum(mask > 0)
            if lung_area < 0.05 * mask.size:
                results["discarded_small"] += 1
                continue
            
            # ✅ FIXED: Only mask non-lung area, NO cropping
            lung_filtered = chunk_imgs[j].copy()
            lung_filtered[mask == 0] = 0  # Non-lung area black
            
            # Directly use filtered image - no cropping
            valid_imgs.append(lung_filtered)
            valid_names.append(chunk_names[j])
            results["dcm_paths"][chunk_names[j]] = chunk_paths[j]
            results["kept"] += 1

        print(f"  Batch {i//BATCH_SIZE + 1}: processed {min(i+BATCH_SIZE, len(all_imgs))}/{len(all_imgs)}")

    print(f"After U-Net: {len(valid_imgs)} valid slices")
    print(f"Discarded (small lung area): {results['discarded_small']}")

    if not valid_imgs:
        results["final_prediction"] = "Unknown"
        with open(os.path.join(output_dir, "results.json"), "w") as f:
            json.dump(results, f, indent=2)
        return results

    # Step 3: Classification with ViT
    print(f"\nRunning ViT Classification...")
    transform = transforms.Compose([
        transforms.ToPILImage(),
        transforms.Resize((224, 224)),
        transforms.ToTensor(),
        transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225])
    ])

    clf_batch = []
    for img in valid_imgs:
        # Convert grayscale to RGB
        if len(img.shape) == 2:
            img_rgb = cv2.cvtColor(img, cv2.COLOR_GRAY2RGB)
        else:
            img_rgb = img
        clf_batch.append(transform(img_rgb))

    if is_onnx:
        batch_np = torch.stack(clf_batch).cpu().numpy()
        ort_inputs = {clf_model.get_inputs()[0].name: batch_np}
        logits_np = clf_model.run(None, ort_inputs)[0]
        def softmax(x):
            e = np.exp(x - np.max(x, axis=1, keepdims=True))
            return e / e.sum(axis=1, keepdims=True)
        probs_np = softmax(logits_np)
        probs = torch.tensor(probs_np)
        preds = torch.tensor(np.argmax(probs_np, axis=1))
    else:
        batch = torch.stack(clf_batch).to(device)
        clf_model.eval()
        with torch.no_grad():
            outputs = clf_model(batch)
            probs = torch.softmax(outputs, dim=1)
            # Apply threshold for malignant (optimal threshold from tuning)
            threshold = 0.3
            raw_preds = torch.argmax(probs, dim=1)
            preds = raw_preds.clone()
            malignant_mask = probs[:, 1] > threshold
            preds[malignant_mask] = 1
            print(f"  Threshold {threshold}: {malignant_mask.sum().item()}/{len(probs)} slices classified as Malignant")

    class_names = ['Benign', 'Malignant', 'Normal']
    class_counts = {"Benign": 0, "Malignant": 0, "Normal": 0}

    for i in range(len(probs)):
        pred_idx = int(preds[i])
        pred_class = class_names[pred_idx]
        class_counts[pred_class] += 1
        results["slices"].append({
            "name": valid_names[i],
            "prediction": pred_class,
            "confidence": round(float(probs[i][pred_idx]), 4),
            "probabilities": {
                "Benign": round(float(probs[i][0]), 4),
                "Malignant": round(float(probs[i][1]), 4),
                "Normal": round(float(probs[i][2]), 4)
            }
        })

    results["class_counts"] = class_counts
    results["kept"] = len(valid_imgs)

    print(f"\nClass counts: {class_counts}")

    # Final decision based on counts
    if class_counts["Malignant"] > 0:
        results["final_prediction"] = "Malignant"
        results["prediction_confidence"] = {
            "class": "Malignant",
            "count": class_counts["Malignant"],
            "percentage": round((class_counts["Malignant"] / len(valid_imgs)) * 100, 2)
        }
    elif class_counts["Benign"] >= class_counts["Normal"]:
        results["final_prediction"] = "Benign"
        results["prediction_confidence"] = {
            "class": "Benign",
            "count": class_counts["Benign"],
            "percentage": round((class_counts["Benign"] / len(valid_imgs)) * 100, 2)
        }
    else:
        results["final_prediction"] = "Normal"
        results["prediction_confidence"] = {
            "class": "Normal",
            "count": class_counts["Normal"],
            "percentage": round((class_counts["Normal"] / len(valid_imgs)) * 100, 2)
        }

    results["search_dir"] = search_dir
    with open(os.path.join(output_dir, "results.json"), "w") as f:
        json.dump(results, f, indent=2)

    print(f"\n{'='*40}")
    print(f"FINAL PREDICTION: {results['final_prediction']}")
    print(f"{'='*40}\n")
    return results

if __name__ == "__main__":
    unet, clf, device = get_models()
    result = run_pipeline(sys.argv[1], sys.argv[2], unet, clf, device)
    print(json.dumps(result))