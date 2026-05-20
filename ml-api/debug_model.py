import tensorflow as tf
import numpy as np
from tensorflow.keras import layers, Model
from PIL import Image

IMG_HEIGHT = 256
IMG_WIDTH  = 256

def conv_block(x, filters):
    x = layers.Conv2D(filters, 3, padding="same")(x)
    x = layers.BatchNormalization()(x)
    x = layers.ReLU()(x)
    x = layers.Conv2D(filters, 3, padding="same")(x)
    x = layers.BatchNormalization()(x)
    x = layers.ReLU()(x)
    return x

def build_unet():
    inputs = layers.Input((IMG_HEIGHT, IMG_WIDTH, 3))
    s1 = conv_block(inputs, 64)
    p1 = layers.MaxPool2D()(s1)
    s2 = conv_block(p1, 128)
    p2 = layers.MaxPool2D()(s2)
    s3 = conv_block(p2, 256)
    p3 = layers.MaxPool2D()(s3)
    s4 = conv_block(p3, 512)
    p4 = layers.MaxPool2D()(s4)
    b  = conv_block(p4, 1024)
    u4 = layers.Conv2DTranspose(512, 2, 2, padding="same")(b)
    d4 = conv_block(layers.Concatenate()([u4, s4]), 512)
    u3 = layers.Conv2DTranspose(256, 2, 2, padding="same")(d4)
    d3 = conv_block(layers.Concatenate()([u3, s3]), 256)
    u2 = layers.Conv2DTranspose(128, 2, 2, padding="same")(d3)
    d2 = conv_block(layers.Concatenate()([u2, s2]), 128)
    u1 = layers.Conv2DTranspose(64, 2, 2, padding="same")(d2)
    d1 = conv_block(layers.Concatenate()([u1, s1]), 64)
    outputs = layers.Conv2D(1, 1, activation="sigmoid")(d1)
    return Model(inputs, outputs)

print("Loading model...")
model = build_unet()
model.load_weights("model.weights.h5")
print("Model loaded!")

# Check weights are non-zero
w = model.layers[1].get_weights()[0]
print(f"\nWeight check: mean={w.mean():.6f}  max={w.max():.6f}")
if abs(w.mean()) < 0.0001:
    print("WARNING: weights still look like zeros!")
else:
    print("Weights look GOOD!")

# Run prediction on test image
img = Image.open("test.jpg").convert("RGB").resize((256, 256))
arr = np.array(img, dtype=np.float32) / 255.0
inp = np.expand_dims(arr, axis=0)

pred = model.predict(inp)
mask = pred[0, :, :, 0]

print(f"\n=== PREDICTION STATS ===")
print(f"Min  : {mask.min():.6f}")
print(f"Max  : {mask.max():.6f}")
print(f"Mean : {mask.mean():.6f}")
print(f"Pixels > 0.5  : {(mask > 0.5).sum()}")
print(f"Pixels > 0.3  : {(mask > 0.3).sum()}")
print(f"Pixels > 0.1  : {(mask > 0.1).sum()}")
print(f"========================")