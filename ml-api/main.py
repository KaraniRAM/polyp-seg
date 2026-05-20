from fastapi import FastAPI, File, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import numpy as np
import cv2
import tensorflow as tf
from tensorflow.keras import layers, Model
from PIL import Image
import io, os, uuid, base64

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

os.makedirs("output_images", exist_ok=True)
app.mount("/output_images", StaticFiles(directory="output_images"), name="output_images")


# ── U-Net (segmentation mask) ───────────────────────────────────────────────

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
    s1 = conv_block(inputs, 64);   p1 = layers.MaxPool2D()(s1)
    s2 = conv_block(p1, 128);      p2 = layers.MaxPool2D()(s2)
    s3 = conv_block(p2, 256);      p3 = layers.MaxPool2D()(s3)
    s4 = conv_block(p3, 512);      p4 = layers.MaxPool2D()(s4)
    b  = conv_block(p4, 1024)
    u4 = layers.Conv2DTranspose(512, 2, 2, padding="same")(b)
    d4 = conv_block(layers.Concatenate()([u4, s4]), 512)
    u3 = layers.Conv2DTranspose(256, 2, 2, padding="same")(d4)
    d3 = conv_block(layers.Concatenate()([u3, s3]), 256)
    u2 = layers.Conv2DTranspose(128, 2, 2, padding="same")(d3)
    d2 = conv_block(layers.Concatenate()([u2, s2]), 128)
    u1 = layers.Conv2DTranspose(64,  2, 2, padding="same")(d2)
    d1 = conv_block(layers.Concatenate()([u1, s1]), 64)
    outputs = layers.Conv2D(1, 1, activation="sigmoid")(d1)
    return Model(inputs, outputs)


# ── EfficientNet (classification) ───────────────────────────────────────────

CLASSES    = ["Adenomatous", "Normal", "Hyperplastic", "Serrated Lesions"]
EFFNET_SIZE = (224, 224)

print("=" * 55)
print("Loading U-Net segmentation model...")
seg_model = build_unet()
seg_model.load_weights("model.weights.h5")
print("U-Net loaded!")

print("Loading EfficientNet classification model...")
cls_model = tf.keras.models.load_model("polyp_efficientnet_model.h5")
print("EfficientNet loaded!")
print("=" * 55)


# ── Preprocessing ───────────────────────────────────────────────────────────

def preprocess_seg(image_bytes):
    img         = Image.open(io.BytesIO(image_bytes)).convert("RGB")
    img_resized = img.resize((IMG_WIDTH, IMG_HEIGHT))
    arr         = np.array(img_resized, dtype=np.float32) / 255.0
    return np.expand_dims(arr, axis=0), img

def preprocess_cls(pil_img):
    img_resized = pil_img.resize(EFFNET_SIZE)
    arr         = np.array(img_resized, dtype=np.float32)
    # EfficientNet expects its own preprocessing, not simple /255
    arr         = tf.keras.applications.efficientnet.preprocess_input(arr)
    return np.expand_dims(arr, axis=0)

# ── Postprocessing ──────────────────────────────────────────────────────────

def run_segmentation(pred_mask, original_img):
    mask     = pred_mask[0, :, :, 0]
    mask_bin = (mask > 0.5).astype(np.uint8)
    polyp_found = bool(mask_bin.sum() > 50)   # ← convert numpy.bool_ to Python bool

    orig_arr = np.array(original_img.resize((IMG_WIDTH, IMG_HEIGHT)), dtype=np.uint8)

    if polyp_found:
        overlay              = orig_arr.copy()
        overlay[mask_bin==1] = [255, 0, 0]
        blended              = cv2.addWeighted(orig_arr, 0.55, overlay, 0.45, 0)
        contours, _          = cv2.findContours(mask_bin, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        blended_bgr          = cv2.cvtColor(blended, cv2.COLOR_RGB2BGR)
        cv2.drawContours(blended_bgr, contours, -1, (0, 0, 255), 2)
        blended              = cv2.cvtColor(blended_bgr, cv2.COLOR_BGR2RGB)
    else:
        blended = orig_arr.copy()

    _, buf = cv2.imencode(".png", cv2.cvtColor(blended, cv2.COLOR_RGB2BGR))
    b64    = base64.b64encode(buf).decode("utf-8")

    filename  = f"{uuid.uuid4().hex}.png"
    save_path = os.path.join("output_images", filename)
    cv2.imwrite(save_path, cv2.cvtColor(blended, cv2.COLOR_RGB2BGR))

    coverage = float(mask_bin.sum()) / (IMG_WIDTH * IMG_HEIGHT)  # float() already correct
    if not polyp_found:
        risk = "None"
    elif coverage < 0.05:
        risk = "Low"
    elif coverage < 0.15:
        risk = "Medium"
    else:
        risk = "High"

    return {
        "polyp_found":         polyp_found,                        # now Python bool
        "polyp_status":        "Positive" if polyp_found else "Negative",
        "risk_level":          risk,
        "coverage_percent":    round(float(coverage) * 100, 2),    # explicit float
        "result_image_base64": b64,
        "saved_image_path":    save_path,
    }


def run_classification(pil_img):
    inp   = preprocess_cls(pil_img)
    preds = cls_model.predict(inp)[0]  # already softmax from model

    # DO NOT apply softmax again — model's last layer is already softmax
    class_scores = {
        CLASSES[i]: round(float(preds[i]) * 100, 2)
        for i in range(len(CLASSES))
    }
    top_class  = CLASSES[int(np.argmax(preds))]
    top_score  = round(float(preds[int(np.argmax(preds))]) * 100, 2)

    return {
        "top_class":    top_class,
        "top_score":    top_score,
        "class_scores": class_scores,
    }

# ── Routes ──────────────────────────────────────────────────────────────────

@app.post("/predict")
async def predict(file: UploadFile = File(...)):
    try:
        image_bytes = await file.read()

        seg_input, orig_img = preprocess_seg(image_bytes)
        seg_pred             = seg_model.predict(seg_input)
        seg_result           = run_segmentation(seg_pred, orig_img)
        cls_result           = run_classification(orig_img)

        # Merge and ensure all values are JSON-serializable
        final = {**seg_result, **cls_result}
        final = {
            k: (bool(v) if isinstance(v, np.bool_) else
                float(v) if isinstance(v, (np.float32, np.float64, np.floating)) else
                int(v)   if isinstance(v, (np.int32,  np.int64,  np.integer))   else
                v)
            for k, v in final.items()
        }
        return final

    except Exception as e:
        print(f"Prediction error: {e}")
        return {"error": str(e)}

@app.get("/health")
def health():
    return {"status": "ok", "models": ["U-Net", "EfficientNet"]}