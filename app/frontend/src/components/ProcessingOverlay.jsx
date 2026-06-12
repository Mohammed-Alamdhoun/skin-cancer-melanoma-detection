import { useEffect, useState } from "react";
import { Crosshair } from "./Icons.jsx";

const STEPS = [
  "Segmenting lesion (U-Net)",
  "Locating crop region",
  "Cropping lesion",
  "Removing hair (DullRazor)",
  "Resizing & padding",
  "Classifying (ResNet50 + ViT)",
];

// Purely cosmetic stepper: the backend runs the whole pipeline in one request,
// so this animates through the stage labels to communicate progress.
export default function ProcessingOverlay({ previewUrl }) {
  const [active, setActive] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setActive((a) => (a < STEPS.length - 1 ? a + 1 : a));
    }, 600);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="card processing" role="status" aria-live="polite">
      <div className="scanner" aria-hidden="true">
        {previewUrl && <img className="scanner__img" src={previewUrl} alt="" />}
        <div className="scanner__grid" />
        <div className="scanner__sweep" />
        <div className="scanner__reticle">
          <Crosshair size={34} />
        </div>
      </div>

      <h3>Analyzing image…</h3>
      <div className="processing__stage">{STEPS[active]}</div>

      <svg className="ekg" viewBox="0 0 240 40" preserveAspectRatio="none" aria-hidden="true">
        <path
          className="ekg__path"
          d="M0 20 H56 l7 -13 l9 26 l8 -27 l6 14 H132 l6 -10 l7 19 l6 -9 H240"
        />
      </svg>

      <div className="processing__steps">
        {STEPS.map((label, i) => (
          <span
            key={label}
            className={`step ${i === active ? "active" : ""} ${i < active ? "done" : ""}`}
          >
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}
