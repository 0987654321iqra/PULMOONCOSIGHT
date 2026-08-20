# preprocessing.py
import pydicom
import cv2
import numpy as np
from config import IMG_SIZE, SKIP_SERIES, LUNG_KEYWORDS

def apply_lung_window(img):
    img = np.clip(img, -1000, 400)
    img = ((img + 1000) / 1400) * 255
    return img.astype(np.uint8)

def crop_lung_region(lung_image, seg_mask):
    seg_mask_uint8 = (seg_mask > 0).astype(np.uint8) * 255
    contours, _ = cv2.findContours(seg_mask_uint8, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    if len(contours) == 0:
        return None
    x_min, y_min = 99999, 99999
    x_max, y_max = 0, 0
    for cnt in contours:
        x, y, w, h = cv2.boundingRect(cnt)
        x_min = min(x_min, x)
        y_min = min(y_min, y)
        x_max = max(x_max, x + w)
        y_max = max(y_max, y + h)
    cropped = lung_image[y_min:y_max, x_min:x_max]
    if cropped.size == 0:
        return None
    return cv2.resize(cropped, (IMG_SIZE, IMG_SIZE), interpolation=cv2.INTER_CUBIC)

def process_dicom_file(dcm_path):
    ds = pydicom.dcmread(dcm_path)
    patient_name = str(getattr(ds, "PatientName", "Unknown")).strip()
    patient_id = str(getattr(ds, "PatientID", "Unknown")).strip()

    desc = getattr(ds, "SeriesDescription", "").lower()
    study_desc = getattr(ds, "StudyDescription", "").lower()
    body_part = getattr(ds, "BodyPartExamined", "").lower()

    # Skip non-diagnostic series
    if any(kw in desc for kw in SKIP_SERIES):
        print(f"  Skipping series: {desc}")
        return None, None, None, False, desc

    # Lung detection - description se
    is_lung_series = any(kw in desc for kw in LUNG_KEYWORDS)
    if not is_lung_series:
        is_lung_series = any(kw in study_desc for kw in ["chest", "lung", "thorax"])
    if not is_lung_series:
        is_lung_series = any(kw in body_part for kw in ["chest", "lung", "thorax"])

    # Pixel array
    img = ds.pixel_array.astype(np.int16)
    if hasattr(ds, 'RescaleSlope') and hasattr(ds, 'RescaleIntercept'):
        img = img * int(ds.RescaleSlope) + int(ds.RescaleIntercept)

    windowed = apply_lung_window(img)
    resized = cv2.resize(windowed, (IMG_SIZE, IMG_SIZE))

    return resized, patient_name, patient_id, is_lung_series, desc