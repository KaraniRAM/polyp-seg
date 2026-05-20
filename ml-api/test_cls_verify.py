import tensorflow as tf
import numpy as np
from PIL import Image
import os

CLASSES = ["Adenomatous", "Normal", "Hyperplastic", "Serrated Lesions"]

cls_model = tf.keras.models.load_model("polyp_efficientnet_model.h5")

# Test with ALL images in output_images folder
print("=== Testing saved output images ===")
output_dir = "output_images"
files = os.listdir(output_dir)[:3] if os.listdir(output_dir) else []

for fname in files:
    path = os.path.join(output_dir, fname)
    img  = Image.open(path).convert("RGB").resize((224, 224))
    arr  = np.array(img, dtype=np.float32) / 255.0
    inp  = np.expand_dims(arr, axis=0)
    pred = cls_model.predict(inp, verbose=0)[0]
    print(f"\nFile: {fname}")
    for i, c in enumerate(CLASSES):
        print(f"  {c}: {pred[i]*100:.2f}%")

# Test with test.jpg
print("\n=== Test with test.jpg ===")
img  = Image.open("test.jpg").convert("RGB").resize((224, 224))
arr  = np.array(img, dtype=np.float32) / 255.0
inp  = np.expand_dims(arr, axis=0)
pred = cls_model.predict(inp, verbose=0)[0]
for i, c in enumerate(CLASSES):
    print(f"  {c}: {pred[i]*100:.2f}%")

print(f"\n=== Model details ===")
print(f"Total layers: {len(cls_model.layers)}")
for i, layer in enumerate(cls_model.layers[-5:]):
    print(f"  Layer {len(cls_model.layers)-5+i}: {layer.name} — {layer.__class__.__name__}")

# Check training class order
print("\n=== IMPORTANT: What was your training class order? ===")
print("Check your training code for ImageDataGenerator or class_indices")
print("Current mapping assumed:")
for i, c in enumerate(CLASSES):
    print(f"  Index {i} = {c}")