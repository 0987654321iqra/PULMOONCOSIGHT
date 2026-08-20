# models.py
import os
import torch
import torch.nn as nn
import torch.nn.functional as F
import timm
import numpy as np
from PIL import Image
from torchvision import transforms

# ============================================
# VIT MODEL ARCHITECTURE
# ============================================

class ViTSmallClassifier(nn.Module):
    def __init__(self, num_classes=3, dropout=0.6):
        super().__init__()
        self.backbone = timm.create_model(
            'vit_small_patch16_224',
            pretrained=False,
            num_classes=0,
            global_pool='token'
        )

        with torch.no_grad():
            dummy = torch.randn(1, 3, 224, 224)
            feat_dim = self.backbone(dummy).shape[1]

        print(f"ViT Feature dim: {feat_dim}")

        self.classifier = nn.Sequential(
            nn.Linear(feat_dim, 512),
            nn.BatchNorm1d(512),
            nn.GELU(),
            nn.Dropout(dropout),
            nn.Linear(512, 256),
            nn.BatchNorm1d(256),
            nn.GELU(),
            nn.Dropout(dropout),
            nn.Linear(256, 128),
            nn.BatchNorm1d(128),
            nn.GELU(),
            nn.Dropout(dropout * 0.8),
            nn.Linear(128, num_classes)
        )

    def forward(self, x):
        features = self.backbone(x)
        return self.classifier(features)


# ============================================
# VIT INFERENCE WRAPPER
# ============================================

class ViTInference:
    def __init__(self, model_path, device=None, threshold=0.45):
        self.device = device or torch.device('cuda' if torch.cuda.is_available() else 'cpu')
        self.threshold = threshold
        self.class_names = ['Benign', 'Malignant', 'Normal']
        
        # Load model
        self.model = ViTSmallClassifier(num_classes=3, dropout=0.6).to(self.device)
        checkpoint = torch.load(model_path, map_location=self.device)
        
        # Handle different checkpoint formats
        if isinstance(checkpoint, dict) and 'model_state_dict' in checkpoint:
            state_dict = checkpoint['model_state_dict']
        elif isinstance(checkpoint, dict) and 'state_dict' in checkpoint:
            state_dict = checkpoint['state_dict']
        else:
            state_dict = checkpoint
        
        # Remove 'module.' prefix if present
        new_state_dict = {}
        for k, v in state_dict.items():
            new_state_dict[k.replace('module.', '')] = v
        
        self.model.load_state_dict(new_state_dict, strict=False)
        self.model.eval()
        
        # Transform
        self.transform = transforms.Compose([
            transforms.Resize((224, 224)),
            transforms.ToTensor(),
            transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])
        ])
        
        print(f"✅ ViT Model loaded on {self.device}")
        print(f"   Threshold: {self.threshold}")
    
    def predict_single_image(self, image):
        """Predict single PIL image or path"""
        if isinstance(image, str):
            image = Image.open(image).convert('RGB')
        elif isinstance(image, np.ndarray):
            image = Image.fromarray(image).convert('RGB')
        
        # Transform
        img_tensor = self.transform(image).unsqueeze(0).to(self.device)
        
        # Inference
        with torch.no_grad():
            outputs = self.model(img_tensor)
            probs = torch.softmax(outputs, dim=1)
            probs_np = probs[0].cpu().numpy()
            
            # Apply threshold for malignant
            if probs_np[1] > self.threshold:
                pred_idx = 1
            else:
                pred_idx = np.argmax(probs_np)
        
        return {
            'class': self.class_names[pred_idx],
            'class_index': int(pred_idx),
            'probabilities': {
                'benign': float(probs_np[0]),
                'malignant': float(probs_np[1]),
                'normal': float(probs_np[2])
            },
            'malignant_risk': float(probs_np[1]),
            'confidence': float(probs_np[pred_idx])
        }
    
    def predict_patient(self, images):
        """Predict multiple images for a patient"""
        predictions = []
        all_probs = []
        results = []
        
        for img in images:
            result = self.predict_single_image(img)
            predictions.append(result['class_index'])
            all_probs.append([
                result['probabilities']['benign'],
                result['probabilities']['malignant'],
                result['probabilities']['normal']
            ])
            results.append(result)
        
        # Aggregate results
        from collections import Counter
        final_idx = Counter(predictions).most_common(1)[0][0]
        avg_probs = np.mean(all_probs, axis=0)
        
        return {
            'final_prediction': self.class_names[final_idx],
            'final_class_index': int(final_idx),
            'average_probabilities': {
                'benign': float(avg_probs[0]),
                'malignant': float(avg_probs[1]),
                'normal': float(avg_probs[2])
            },
            'per_image_predictions': results,
            'confidence': float(avg_probs[final_idx]),
            'total_images': len(images),
            'malignant_count': predictions.count(1)
        }


# ============================================
# MAIN MODEL CLASS (Compatible with existing code)
# ============================================

class ViTModel(nn.Module):
    """Wrapper class to maintain same interface as DCSwinB"""
    def __init__(self, num_classes=3, dropout=0.6, threshold=0.45):
        super().__init__()
        self.model = ViTSmallClassifier(num_classes=num_classes, dropout=dropout)
        self.threshold = threshold
        self.class_names = ['Benign', 'Malignant', 'Normal']
        
    def forward(self, x):
        return self.model(x)
    
    def predict_with_threshold(self, logits):
        """Apply threshold for malignant class"""
        probs = F.softmax(logits, dim=1)
        probs_np = probs.cpu().numpy()
        
        predictions = []
        for i in range(len(probs_np)):
            if probs_np[i][1] > self.threshold:
                predictions.append(1)
            else:
                predictions.append(np.argmax(probs_np[i]))
        
        return torch.tensor(predictions)


# ============================================
# LOAD FUNCTION (Replaces get_models)
# ============================================

def get_models():
    script_dir = os.path.dirname(os.path.abspath(__file__))
    UNET_PATH = os.path.join(script_dir, "segmetation_attentionUnetfv2_.h5")
    VIT_PATH = os.path.join(script_dir, "vit_stage2_v3__best.pth")  # Change to your model path
    THRESHOLD = 0.3  # Optimal threshold from tuning

    print("Loading AI Models...")
    
    # Load U-Net
    from tensorflow.keras.models import load_model
    unet = load_model(UNET_PATH, compile=False)
    print("  ✓ U-Net loaded")

    # Load ViT Model
    print("  Loading ViT Model from .pth...")
    vit_model = ViTSmallClassifier(num_classes=3, dropout=0.6)
    
    checkpoint = torch.load(VIT_PATH, map_location='cpu')
    
    # Handle different checkpoint formats
    if isinstance(checkpoint, dict) and 'model_state_dict' in checkpoint:
        state_dict = checkpoint['model_state_dict']
    elif isinstance(checkpoint, dict) and 'state_dict' in checkpoint:
        state_dict = checkpoint['state_dict']
    else:
        state_dict = checkpoint
    
    # Remove 'module.' prefix if present
    new_state_dict = {}
    for k, v in state_dict.items():
        new_state_dict[k.replace('module.', '')] = v
    
    missing, unexpected = vit_model.load_state_dict(new_state_dict, strict=False)
    print(f"  ✓ ViT Model loaded — Missing: {len(missing)}, Unexpected: {len(unexpected)}")
    
    vit_model.eval()
    
    # Return ONLY 3 values (unet, vit_model, device)
    return unet, vit_model, 'cpu'  

