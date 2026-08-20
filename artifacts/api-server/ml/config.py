# config.py
IMG_SIZE = 224
NUM_CLASSES = 3
CLASS_NAMES = ['Bengin cases', 'Malignant cases', 'Normal cases']
SHORT_NAMES = ['Benign', 'Malignant', 'Normal']
MEAN = [0.485, 0.456, 0.406]
STD = [0.229, 0.224, 0.225]
BATCH_SIZE = 4
SKIP_SERIES = ["scout", "dose", "report", "record", "topogram", "localizer", "surview"]
LUNG_KEYWORDS = ["lung", "thorax", "chest", "pulmo", "mediastinum", "thoracic", "ct chest", "hrct", "lunge"]