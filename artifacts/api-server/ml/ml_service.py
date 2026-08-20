from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from PIL import Image
import predict
import os
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import asyncio
from concurrent.futures import ThreadPoolExecutor

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class PredictionRequest(BaseModel):
    input_path: str
    output_dir: str

# Global model load - FIXED: device argument add karo
print("Loading models at startup...")
unet_model, clf_model, device = predict.get_models()
print("Models ready!")

executor = ThreadPoolExecutor(max_workers=1)



@app.post("/process")
async def process_scan(request: PredictionRequest):
    try:
        loop = asyncio.get_event_loop()
        result = await loop.run_in_executor(
            executor,
            lambda: predict.run_pipeline(
                request.input_path,
                request.output_dir,
                unet_model,
                clf_model,
                device
            )
        )
        return JSONResponse(content=result)
    except Exception as e:
        print(f"Error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

class ImageRequest(BaseModel):
    input_path: str
    output_dir: str

@app.post("/process-image")
@app.post("/process-image")
async def process_image(request: ImageRequest):
    try:
        import cv2
        import numpy as np
        import base64
        from torchvision import transforms
        import torch

        # Step 1: Image load karo
        img = cv2.imread(request.input_path, cv2.IMREAD_GRAYSCALE)
        if img is None:
            raise HTTPException(status_code=400, detail="Image load failed")

        # Step 2: Resize
        img_resized = cv2.resize(img, (224, 224))

        # Step 3: Base64 encode (display ke liye)
        _, buffer = cv2.imencode('.png', img_resized)
        img_b64 = base64.b64encode(buffer).decode('utf-8')

        # Step 4: Classify seedha
        transform = transforms.Compose([
            transforms.ToPILImage(),
            transforms.Resize((224, 224)),
            transforms.ToTensor(),
            transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225])
        ])

        img_rgb = cv2.cvtColor(img_resized, cv2.COLOR_GRAY2RGB)
        tensor = transform(img_rgb).unsqueeze(0).to(device)

        clf_model.eval()
        with torch.no_grad():
            outputs = clf_model(tensor)
            probs = torch.softmax(outputs, dim=1)
            pred_idx = torch.argmax(probs, dim=1).item()
            if probs[0][1] > 0.3:
                pred_idx = 1

        class_names = ['Benign', 'Malignant', 'Normal']
        pred_class = class_names[pred_idx]
        fname = os.path.splitext(os.path.basename(request.input_path))[0]

        return {
            "patient_name": "Unknown",
            "patient_id": "N/A",
            "total": 1,
            "kept": 1,
            "discarded_small": 0,
            "final_prediction": pred_class,
            "slices": [{
                "name": fname,
                "prediction": pred_class,
                "confidence": round(float(probs[0][pred_idx]), 4),
                "image": img_b64,
                "probabilities": {
                    "Benign": round(float(probs[0][0]), 4),
                    "Malignant": round(float(probs[0][1]), 4),
                    "Normal": round(float(probs[0][2]), 4)
                }
            }]
        }

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    


@app.get("/render-slice")
async def render_slice(dcm_path: str):
    """
    Raw image return karo — pipeline se enhance karke (HU windowing + CLAHE)
    Crop ya segmentation nahi — full slice enhanced
    """
    import pydicom
    import numpy as np
    import cv2
    import base64

    if not os.path.exists(dcm_path):
        raise HTTPException(status_code=404, detail="File not found")

    try:
        ds = pydicom.dcmread(dcm_path)

        # Step 1: HU conversion
        img = ds.pixel_array.astype(np.int16)
        if hasattr(ds, 'RescaleSlope') and hasattr(ds, 'RescaleIntercept'):
            img = img * int(ds.RescaleSlope) + int(ds.RescaleIntercept)

        # Step 2: Lung window (same as pipeline)
        img = predict.apply_lung_window(img)

        # Step 3: CLAHE — contrast enhance karo (better visibility)
        clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
        img = clahe.apply(img)

        # Step 4: Resize to 512x512 for display (full slice, no crop)
        img = cv2.resize(img, (512, 512), interpolation=cv2.INTER_CUBIC)

        # Encode
        _, buffer = cv2.imencode('.png', img)
        img_base64 = base64.b64encode(buffer).decode('utf-8')

        return {"image": img_base64}

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=5000)