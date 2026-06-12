"""End-to-end melanoma classification pipeline.

Runs the same sequence used in the notebook, but instead of writing crops to
disk it captures each intermediate stage (image + metadata + timing) so the
frontend can visualise how an input image flows to a prediction:

    input -> U-Net segmentation -> adaptive crop -> DullRazor hair removal
          -> resize + pad (224) -> ResNet50 + ViT hybrid -> benign / malignant
"""

import base64
import time
from pathlib import Path

import cv2
import numpy as np
import torch
import torch.nn.functional as F
from torchvision import transforms

from model_defs import UNet, HybridModel

# --------------------------------------------------------------------------- #
# Configuration
# --------------------------------------------------------------------------- #
MODELS_DIR = Path(__file__).resolve().parents[2] / "models"
UNET_WEIGHTS = MODELS_DIR / "best_unet_v_72.pth"
HYBRID_WEIGHTS = MODELS_DIR / "best_model_v2_94.pth"

SEG_SIZE = (256, 256)        # U-Net input size
MASK_THRESHOLD = 0.5
MIN_CROP_SIZE = 100
TARGET_SIZE = 224            # classifier input size
HAIR_THRESHOLD = 0.01
DISPLAY_MAX = 640            # cap on returned image dimension (keeps payload small)

CLASS_NAMES = ["benign", "malignant"]

IMAGENET_MEAN = [0.485, 0.456, 0.406]
IMAGENET_STD = [0.229, 0.224, 0.225]


# --------------------------------------------------------------------------- #
# Image encoding helpers
# --------------------------------------------------------------------------- #
def _downscale(rgb: np.ndarray, max_dim: int = DISPLAY_MAX) -> np.ndarray:
    h, w = rgb.shape[:2]
    scale = max_dim / max(h, w)
    if scale < 1.0:
        rgb = cv2.resize(rgb, (int(w * scale), int(h * scale)), interpolation=cv2.INTER_AREA)
    return rgb


def to_data_url(rgb: np.ndarray, downscale: bool = True) -> str:
    """Encode an RGB uint8 array as a base64 PNG data URL."""
    if downscale:
        rgb = _downscale(rgb)
    bgr = cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR)
    ok, buf = cv2.imencode(".png", bgr)
    if not ok:
        raise RuntimeError("Failed to encode image")
    b64 = base64.b64encode(buf.tobytes()).decode("ascii")
    return f"data:image/png;base64,{b64}"


# --------------------------------------------------------------------------- #
# Pipeline
# --------------------------------------------------------------------------- #
class MelanomaPipeline:
    def __init__(self, device: str | None = None):
        self.device = torch.device(
            device or ("cuda" if torch.cuda.is_available() else "cpu")
        )

        self.unet = UNet().to(self.device)
        self.unet.load_state_dict(
            torch.load(UNET_WEIGHTS, map_location=self.device, weights_only=False)
        )
        self.unet.eval()

        self.hybrid = HybridModel().to(self.device)
        self.hybrid.load_state_dict(
            torch.load(HYBRID_WEIGHTS, map_location=self.device, weights_only=False)
        )
        self.hybrid.eval()

        self.classify_tf = transforms.Compose([
            transforms.ToPILImage(),
            transforms.ToTensor(),
            transforms.Normalize(mean=IMAGENET_MEAN, std=IMAGENET_STD),
        ])

    # -- individual stages -------------------------------------------------- #
    def _segment(self, rgb: np.ndarray):
        """Return (binary mask at original resolution, raw probability map)."""
        resized = cv2.resize(rgb, SEG_SIZE)
        tensor = torch.tensor(resized.transpose(2, 0, 1), dtype=torch.float32) / 255.0
        tensor = tensor.unsqueeze(0).to(self.device)

        with torch.no_grad():
            prob = torch.sigmoid(self.unet(tensor))
        mask = (prob > MASK_THRESHOLD).float()[0, 0].cpu().numpy()
        mask_uint8 = (mask * 255).astype(np.uint8)
        mask_full = cv2.resize(
            mask_uint8, (rgb.shape[1], rgb.shape[0]), interpolation=cv2.INTER_NEAREST
        )
        return mask_full

    def _adaptive_bbox(self, rgb: np.ndarray, mask_full: np.ndarray):
        """Replicates LesionCropper: bbox + adaptive padding. Returns dict."""
        ys, xs = np.where(mask_full > 0)
        h_img, w_img = rgb.shape[:2]

        if len(xs) == 0 or len(ys) == 0:
            return {"found": False, "bbox": (0, 0, w_img, h_img), "scale": 0.0,
                    "ratio": 0.0, "reason": "no lesion detected — using full image"}

        x_min, x_max = int(xs.min()), int(xs.max())
        y_min, y_max = int(ys.min()), int(ys.max())
        w, h = x_max - x_min, y_max - y_min

        if w < MIN_CROP_SIZE or h < MIN_CROP_SIZE:
            return {"found": False, "bbox": (0, 0, w_img, h_img), "scale": 0.0,
                    "ratio": (w * h) / (w_img * h_img),
                    "reason": "lesion smaller than min crop size — using full image"}

        ratio = (w * h) / (w_img * h_img)
        if ratio < 0.05:
            scale = 0.2
        elif ratio < 0.2:
            scale = 0.15
        else:
            scale = 0.1

        pad_w, pad_h = int(w * scale), int(h * scale)
        x_min = max(0, x_min - pad_w)
        y_min = max(0, y_min - pad_h)
        x_max = min(w_img, x_max + pad_w)
        y_max = min(h_img, y_max + pad_h)

        return {"found": True, "bbox": (x_min, y_min, x_max, y_max),
                "scale": scale, "ratio": ratio,
                "reason": f"adaptive padding {int(scale * 100)}% (area ratio {ratio:.1%})"}

    def _mask_overlay(self, rgb, mask_full):
        """Translucent green lesion mask + crisp contour edge on the original image."""
        overlay = rgb.copy()
        green = np.zeros_like(rgb)
        green[mask_full > 0] = (0, 255, 0)
        overlay = cv2.addWeighted(overlay, 1.0, green, 0.45, 0)
        contours, _ = cv2.findContours(mask_full, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        cv2.drawContours(overlay, contours, -1, (57, 255, 136), 2)
        return overlay

    def _bbox_reticle(self, rgb, bbox):
        """Red targeting reticle (faint box + bright corner brackets + crosshair)."""
        img = rgb.copy()
        x0, y0, x1, y1 = bbox
        red = (255, 64, 64)

        # faint full rectangle
        faint = img.copy()
        cv2.rectangle(faint, (x0, y0), (x1, y1), red, 2)
        img = cv2.addWeighted(faint, 0.45, img, 0.55, 0)

        # bright corner brackets
        bracket = max(12, int(min(x1 - x0, y1 - y0) * 0.18))
        t = 3
        for cx, cy, dx, dy in [(x0, y0, 1, 1), (x1, y0, -1, 1), (x0, y1, 1, -1), (x1, y1, -1, -1)]:
            cv2.line(img, (cx, cy), (cx + dx * bracket, cy), red, t)
            cv2.line(img, (cx, cy), (cx, cy + dy * bracket), red, t)

        # center crosshair
        ccx, ccy = (x0 + x1) // 2, (y0 + y1) // 2
        cv2.line(img, (ccx - 9, ccy), (ccx + 9, ccy), red, 2)
        cv2.line(img, (ccx, ccy - 9), (ccx, ccy + 9), red, 2)
        return img

    def _has_hair(self, rgb):
        gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
        kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (9, 9))
        blackhat = cv2.morphologyEx(gray, cv2.MORPH_BLACKHAT, kernel)
        _, mask = cv2.threshold(blackhat, 10, 255, cv2.THRESH_BINARY)
        fraction = float(np.sum(mask > 0) / mask.size)
        return fraction > HAIR_THRESHOLD, fraction, mask

    def _dull_razor(self, rgb):
        has_hair, fraction, mask = self._has_hair(rgb)
        if not has_hair:
            return rgb, False, fraction
        inpainted = cv2.inpaint(rgb, mask, 1, cv2.INPAINT_TELEA)
        return inpainted, True, fraction

    def _resize_with_padding(self, rgb, target=TARGET_SIZE, pad_value=0):
        h, w = rgb.shape[:2]
        if h > w:
            new_h = target
            new_w = max(1, int(w * (target / h)))
        else:
            new_w = target
            new_h = max(1, int(h * (target / w)))
        resized = cv2.resize(rgb, (new_w, new_h))
        top = (target - new_h) // 2
        bottom = target - new_h - top
        left = (target - new_w) // 2
        right = target - new_w - left
        return cv2.copyMakeBorder(
            resized, top, bottom, left, right,
            borderType=cv2.BORDER_CONSTANT, value=pad_value,
        )

    # -- orchestration ------------------------------------------------------ #
    def run(self, image_bytes: bytes) -> dict:
        t_start = time.perf_counter()

        arr = np.frombuffer(image_bytes, np.uint8)
        bgr = cv2.imdecode(arr, cv2.IMREAD_COLOR)
        if bgr is None:
            raise ValueError("Could not decode image. Please upload a valid image file.")
        rgb = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)
        orig_h, orig_w = rgb.shape[:2]

        stages = []

        # Stage 1: input
        stages.append({
            "id": "input",
            "name": "Input Image",
            "description": "The original dermoscopic image as uploaded.",
            "image": to_data_url(rgb),
            "meta": {"width": orig_w, "height": orig_h},
        })

        # Stage 2: U-Net segmentation (pixel-wise mask)
        t0 = time.perf_counter()
        mask_full = self._segment(rgb)
        bbox_info = self._adaptive_bbox(rgb, mask_full)
        seg_ms = (time.perf_counter() - t0) * 1000
        lesion_px = int(np.sum(mask_full > 0))
        coverage = lesion_px / (orig_h * orig_w)
        stages.append({
            "id": "segmentation",
            "name": "U-Net Segmentation",
            "description": "A U-Net predicts a pixel-wise lesion mask (green) at 256×256, "
                           "upsampled to full resolution with a crisp contour edge.",
            "image": to_data_url(self._mask_overlay(rgb, mask_full)),
            "extra_image": to_data_url(cv2.cvtColor(mask_full, cv2.COLOR_GRAY2RGB)),
            "extra_label": "Binary mask",
            "meta": {
                "lesion_coverage": round(coverage, 4),
                "mask_threshold": MASK_THRESHOLD,
                "duration_ms": round(seg_ms, 1),
            },
        })

        # Stage 3: adaptive crop region (red reticle on the lesion)
        bx = bbox_info["bbox"]
        stages.append({
            "id": "localization",
            "name": "Adaptive Crop Region",
            "description": "An adaptively-padded bounding box (red) is derived from the "
                           "mask — this is the region that will be cropped.",
            "image": to_data_url(self._bbox_reticle(rgb, bx)),
            "meta": {
                "region": f"{bx[0]},{bx[1]} → {bx[2]},{bx[3]}",
                "padding_scale": bbox_info["scale"],
                "lesion_area": round(bbox_info["ratio"], 4),
                "note": bbox_info["reason"],
            },
        })

        # Stage 4: adaptive crop
        x_min, y_min, x_max, y_max = bbox_info["bbox"]
        cropped = rgb[y_min:y_max, x_min:x_max]
        if cropped.size == 0:
            cropped = rgb
        stages.append({
            "id": "crop",
            "name": "Adaptive Crop",
            "description": "The lesion is cropped from the background with adaptive "
                           "padding scaled to the lesion size.",
            "image": to_data_url(cropped),
            "meta": {
                "crop_width": int(x_max - x_min),
                "crop_height": int(y_max - y_min),
                "padding_scale": bbox_info["scale"],
                "note": bbox_info["reason"],
            },
        })

        # Stage 5: DullRazor hair removal
        t0 = time.perf_counter()
        dehaired, hair_detected, hair_fraction = self._dull_razor(cropped)
        hair_ms = (time.perf_counter() - t0) * 1000
        stages.append({
            "id": "hair_removal",
            "name": "DullRazor Hair Removal",
            "description": "Hair artifacts are detected via black-hat morphology and "
                           "digitally inpainted. Skipped when no hair is found.",
            "image": to_data_url(dehaired),
            "meta": {
                "hair_detected": hair_detected,
                "hair_fraction": round(hair_fraction, 4),
                "duration_ms": round(hair_ms, 1),
                "note": "hair removed" if hair_detected else "no significant hair — passthrough",
            },
        })

        # Stage 6: resize + pad
        padded = self._resize_with_padding(dehaired)
        stages.append({
            "id": "resize",
            "name": "Resize + Pad (224×224)",
            "description": "Aspect-ratio-preserving resize with zero padding to the "
                           "224×224 input expected by the classifier.",
            "image": to_data_url(padded, downscale=False),
            "meta": {"output_size": f"{TARGET_SIZE}×{TARGET_SIZE}"},
        })

        # Stage 7: hybrid classification
        t0 = time.perf_counter()
        tensor = self.classify_tf(padded).unsqueeze(0).to(self.device)
        with torch.no_grad():
            logits = self.hybrid(tensor)
            probs = F.softmax(logits, dim=1)[0].cpu().numpy()
        cls_ms = (time.perf_counter() - t0) * 1000

        pred_idx = int(np.argmax(probs))
        result = {
            "prediction": CLASS_NAMES[pred_idx],
            "predicted_index": pred_idx,
            "confidence": float(probs[pred_idx]),
            "probabilities": {CLASS_NAMES[i]: float(probs[i]) for i in range(len(CLASS_NAMES))},
        }

        total_ms = (time.perf_counter() - t_start) * 1000
        return {
            "stages": stages,
            "result": result,
            "timing": {
                "total_ms": round(total_ms, 1),
                "segmentation_ms": round(seg_ms, 1),
                "hair_removal_ms": round(hair_ms, 1),
                "classification_ms": round(cls_ms, 1),
            },
            "device": str(self.device),
        }
