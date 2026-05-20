import tensorflow as tf
import numpy as np
from PIL import Image

CLASSES = ["Adenomatous", "Normal", "Hyperplastic", "Serrated Lesions"]

cls_model = tf.keras.models.load_model("polyp_efficientnet_model.h5")
img       = Image.open("test.jpg").convert("RGB").resize((224, 224))
arr       = np.array(img, dtype=np.float32)

print("=== METHOD 1: Simple /255 ===")
inp1  = np.expand_dims(arr / 255.0, axis=0)
p1    = cls_model.predict(inp1, verbose=0)[0]
for i, c in enumerate(CLASSES):
    print(f"  {c}: {p1[i]*100:.2f}%")

print("\n=== METHOD 2: EfficientNet preprocess_input ===")
inp2  = np.expand_dims(tf.keras.applications.efficientnet.preprocess_input(arr.copy()), axis=0)
p2    = cls_model.predict(inp2, verbose=0)[0]
for i, c in enumerate(CLASSES):
    print(f"  {c}: {p2[i]*100:.2f}%")

print("\n=== METHOD 3: /127.5 - 1 (MobileNet style) ===")
inp3  = np.expand_dims((arr / 127.5) - 1.0, axis=0)
p3    = cls_model.predict(inp3, verbose=0)[0]
for i, c in enumerate(CLASSES):
    print(f"  {c}: {p3[i]*100:.2f}%")