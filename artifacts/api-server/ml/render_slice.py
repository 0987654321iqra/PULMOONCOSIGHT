import sys
import pydicom
import cv2
import numpy as np
import base64

def render_dicom(dcm_path):
    ds = pydicom.dcmread(dcm_path)
    img = ds.pixel_array.astype(np.int16)
    if hasattr(ds, 'RescaleSlope') and hasattr(ds, 'RescaleIntercept'):
        img = img * int(ds.RescaleSlope) + int(ds.RescaleIntercept)
    img = np.clip(img, -1000, 400)
    img = ((img + 1000) / 1400 * 255).astype(np.uint8)
    img = cv2.resize(img, (256, 256))
    _, buffer = cv2.imencode('.png', img)
    return base64.b64encode(buffer).decode('utf-8')

if __name__ == "__main__":
    print(render_dicom(sys.argv[1]))