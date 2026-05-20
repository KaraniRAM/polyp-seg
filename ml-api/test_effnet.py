import tensorflow as tf
import numpy as np
from PIL import Image

CLASSES = ["Adenomatous", "Normal", "Hyperplastic", "Serrated Lesions"]

print("Loading EfficientNet model...")
cls_model = tf.keras.models.load_model("polyp_efficientnet_model.h5")
print("Loaded!")

# Print model summary
print("\n=== MODEL OUTPUT LAYER ===")
print(f"Output shape : {cls_model.output_shape}")
print(f"Output layer : {cls_model.layers[-1].name}")
print(f"Activation   : {cls_model.layers[-1].get_config().get('activation', 'none')}")

# Load test image
img  = Image.open("test.jpg").convert("RGB").resize((224, 224))
arr  = np.array(img, dtype=np.float32) / 255.0
inp  = np.expand_dims(arr, axis=0)

# Raw prediction
preds = cls_model.predict(inp)[0]

print(f"\n=== RAW OUTPUT ===")
print(f"Shape  : {preds.shape}")
print(f"Values : {preds}")
print(f"Min    : {preds.min():.6f}")
print(f"Max    : {preds.max():.6f}")
print(f"Sum    : {preds.sum():.6f}")

print(f"\n=== IF SOFTMAX APPLIED ===")
softmax = np.exp(preds) / np.sum(np.exp(preds))
print(f"Values : {softmax}")
print(f"Sum    : {softmax.sum():.6f}")

print(f"\n=== IF SIGMOID APPLIED ===")
sigmoid = 1 / (1 + np.exp(-preds))
print(f"Values : {sigmoid}")

print(f"\n=== CURRENT MAPPING ===")
for i, cls in enumerate(CLASSES):
    print(f"  Index {i} → {cls} : {preds[i]:.6f}")

print(f"\n=== NUMBER OF OUTPUT CLASSES ===")
print(f"Model outputs {preds.shape[0]} values")
print(f"CLASSES list has {len(CLASSES)} entries")