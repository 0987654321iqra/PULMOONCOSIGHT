# segmentation.py
import cv2
import numpy as np
from config import IMG_SIZE

def segment_with_unet_batch(imgs, unet_model):
    resized_imgs = [cv2.resize(img, (256, 256)) for img in imgs]
    batch = np.array([img / 255.0 for img in resized_imgs], dtype=np.float32)
    batch = np.expand_dims(batch, axis=-1)
    preds = unet_model.predict(batch, verbose=0)
    masks = (preds > 0.1).astype(np.uint8).squeeze(axis=-1)
    return np.array([cv2.resize(mask, (IMG_SIZE, IMG_SIZE)) for mask in masks])