# Melanoma Pipeline Explorer

An interactive web app that visualizes the end-to-end skin-lesion classification
pipeline from [`../notebooks/unet_segmentation_hybrid_resnet_vit.ipynb`](../notebooks/unet_segmentation_hybrid_resnet_vit.ipynb).
Upload a dermoscopic image and watch it flow through every stage — with the **real
output of each step**, produced by the actual trained models.

```
input → U-Net segmentation → adaptive crop region → adaptive crop
      → DullRazor hair removal → resize + pad (224)
      → ResNet50 + ViT hybrid → benign / malignant
```

## Architecture

| Layer | Stack | Location |
|-------|-------|----------|
| Backend | FastAPI + PyTorch (real inference) | [`backend/`](backend/) |
| Frontend | React + Vite | [`frontend/`](frontend/) |

The backend loads two checkpoints from [`../models/`](../models/):

- `best_unet_v_72.pth` — U-Net segmentation
- `best_model_v2_94.pth` — ResNet50 + ViT hybrid classifier

It exposes:

- `GET /api/health` — readiness + device (CPU/CUDA)
- `POST /api/classify` — runs the full pipeline, returning each stage's image,
  metadata, and timing as JSON.

The frontend's dev server proxies `/api` to the backend, so no CORS setup is needed.

## Prerequisites

- **Python** with `torch`, `torchvision`, and `opencv` already available
  (this environment has torch 2.x + CUDA).
- Backend server deps: `pip install -r backend/requirements.txt`
  (installs FastAPI, Uvicorn, python-multipart; **not** torch).
- **Node** 18+ and npm.

## Run

### Option A — one command

```bash
./run.sh        # starts both servers; Ctrl-C stops both
```

### Option B — two terminals

```bash
# Terminal 1 — backend
cd backend
pip install -r requirements.txt          # first time only
python3 -m uvicorn main:app --port 8000

# Terminal 2 — frontend
cd frontend
npm install                              # first time only
npm run dev
```

Then open **http://localhost:5173**.

## Build for production

```bash
cd frontend && npm run build     # outputs to frontend/dist/
```

To serve the built frontend behind the same origin as the API, point a static
server / reverse proxy at `frontend/dist` and forward `/api` to the backend.

## Features

- Drag-and-drop or click-to-browse upload (JPG, PNG, WebP, BMP, TIFF)
- Client- and server-side validation with friendly errors
- Six-stage pipeline visualization showing the **real** intermediate image at each
  step — segmentation (green mask + contour), the adaptive crop region (red
  targeting reticle), the crop, hair removal, and the padded classifier input
- **Interactive inspection**: click any stage to open a lightbox with the enlarged
  image, full metadata, prev/next navigation (mouse or arrow keys), an
  overlay ⇄ mask toggle, and a one-click **Walkthrough** that auto-plays the pipeline
- Classification result with an animated confidence gauge, per-class probability
  bars, and per-stage timing + device readout
- Clinical "medical-imaging" design: scan-grid backdrop, a scanner sweep + EKG
  trace during processing, and targeting reticles on imaging panels
- Light / dark theme toggle (persisted), responsive layout, keyboard-accessible,
  and `prefers-reduced-motion` aware

## Notes

- First request after startup is slower (model warmup); subsequent GPU inference
  is typically tens of milliseconds.
- **Research demonstration only — not a medical device.** Do not use for diagnosis.
