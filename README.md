# Skin Cancer (Melanoma) Detection — U-Net Segmentation + Hybrid ResNet50/ViT

An end-to-end deep-learning pipeline that classifies dermoscopic skin-lesion images
as **benign** or **malignant**, with an interactive web app that visualizes every
stage of the pipeline.

## Pipeline

```
input → U-Net segmentation → adaptive crop → DullRazor hair removal
      → resize + pad (224) → ResNet50 + ViT-B/16 hybrid → benign / malignant
```

## Results

| Stage          | Model                                        | Metric                                     |
| -------------- | -------------------------------------------- | ------------------------------------------ |
| Segmentation   | U-Net                                        | Dice 0.77, IoU 0.64                        |
| Classification | ResNet50 + ViT-B/16 hybrid                   | **93% accuracy, 0.93 F1, 0.975 AUC** |
| Baseline       | XGBoost (color-histogram + texture features) | 0.92 F1                                    |

Dataset: ~10,000 dermoscopic images (benign / malignant).

## Data sources

- **Classification** — [Melanoma Skin Cancer Dataset of 10,000 Images](https://www.kaggle.com/datasets/hasnainjaved/melanoma-skin-cancer-dataset-of-10000-images) (Kaggle), labeled benign / malignant.
- **Segmentation** — [ISIC Challenge — Task 1: Lesion Segmentation](https://challenge.isic-archive.com/data/) (ISIC Archive), dermoscopic images with ground-truth lesion masks.q213

## Repository layout

```
unet_segmentation_hybrid_resnet_vit.ipynb   # full training + evaluation notebook
app/        # interactive web app (FastAPI + PyTorch backend, React + Vite frontend)
outputs/    # sample results & visualizations
```

> `data/` and `models/` (trained `.pth` checkpoints) are excluded from the repo
> due to size. Place the dataset under `data/` and the checkpoints under `models/`
> to run training or the app locally.

## Web app

See [`app/README.md`](app/README.md) for full setup. Quick start:

```bash
cd app
./run.sh        # starts FastAPI backend + React frontend
```

Then open http://localhost:5173.

## Disclaimer

Research demonstration only — **not a medical device**. Do not use for diagnosis.
