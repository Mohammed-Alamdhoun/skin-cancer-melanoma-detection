"""FastAPI server exposing the melanoma classification pipeline.

Endpoints:
    GET  /api/health    -> readiness + device info
    POST /api/classify  -> run the full pipeline on an uploaded image
"""

import io

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from pipeline import MelanomaPipeline

MAX_UPLOAD_BYTES = 15 * 1024 * 1024  # 15 MB
ALLOWED_TYPES = {"image/jpeg", "image/png", "image/webp", "image/bmp", "image/tiff"}

app = FastAPI(title="Melanoma Pipeline API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Models are loaded once at startup and reused across requests.
pipeline: MelanomaPipeline | None = None


@app.on_event("startup")
def _load_models():
    global pipeline
    pipeline = MelanomaPipeline()
    print(f"[startup] Models loaded on device: {pipeline.device}")


@app.get("/api/health")
def health():
    if pipeline is None:
        return {"status": "loading"}
    return {"status": "ready", "device": str(pipeline.device)}


@app.post("/api/classify")
async def classify(file: UploadFile = File(...)):
    if pipeline is None:
        raise HTTPException(status_code=503, detail="Models are still loading. Try again shortly.")

    if file.content_type not in ALLOWED_TYPES:
        raise HTTPException(
            status_code=415,
            detail=f"Unsupported file type '{file.content_type}'. "
                   "Please upload a JPG, PNG, WebP, BMP, or TIFF image.",
        )

    data = await file.read()
    if len(data) == 0:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")
    if len(data) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="Image is too large (max 15 MB).")

    try:
        return pipeline.run(data)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(status_code=500, detail=f"Inference failed: {exc}")
