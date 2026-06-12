import { useEffect, useState, useCallback } from "react";
import Header from "./components/Header.jsx";
import Dropzone from "./components/Dropzone.jsx";
import ProcessingOverlay from "./components/ProcessingOverlay.jsx";
import StageCard from "./components/StageCard.jsx";
import ResultPanel from "./components/ResultPanel.jsx";
import Lightbox from "./components/Lightbox.jsx";
import { ArrowRight, Refresh, Play } from "./components/Icons.jsx";
import { getHealth, classifyImage } from "./api.js";

const FLOW = ["Input", "U-Net", "Localize", "Crop", "DullRazor", "Resize", "ResNet + ViT"];

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function initialTheme() {
  const saved = localStorage.getItem("theme");
  if (saved === "light" || saved === "dark") return saved;
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export default function App() {
  const [theme, setTheme] = useState(initialTheme);
  const [health, setHealth] = useState({ status: "loading" });

  const [phase, setPhase] = useState("idle"); // idle | preview | processing | done
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [fileMeta, setFileMeta] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [lightbox, setLightbox] = useState(null); // { index, playing } | null

  // --- theme ---
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("theme", theme);
  }, [theme]);

  // --- health polling until ready ---
  useEffect(() => {
    let stop = false;
    const check = async () => {
      const h = await getHealth();
      if (stop) return;
      setHealth(h);
      if (h.status !== "ready") setTimeout(check, 2500);
    };
    check();
    return () => {
      stop = true;
    };
  }, []);

  const reset = useCallback(() => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(null);
    setPreviewUrl(null);
    setFileMeta(null);
    setResult(null);
    setError("");
    setLightbox(null);
    setPhase("idle");
  }, [previewUrl]);

  const onFile = useCallback(
    (f) => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      const url = URL.createObjectURL(f);
      setFile(f);
      setPreviewUrl(url);
      setResult(null);
      setError("");
      setPhase("preview");

      const img = new Image();
      img.onload = () =>
        setFileMeta({
          name: f.name,
          size: formatBytes(f.size),
          type: (f.type.split("/")[1] || "").toUpperCase(),
          dims: `${img.naturalWidth} × ${img.naturalHeight}`,
        });
      img.src = url;
    },
    [previewUrl]
  );

  const analyze = useCallback(async () => {
    if (!file) return;
    setPhase("processing");
    setError("");
    try {
      const data = await classifyImage(file);
      setResult(data);
      setPhase("done");
    } catch (e) {
      setError(e.message || "Something went wrong.");
      setPhase("preview");
    }
  }, [file]);

  return (
    <div className="app">
      <Header
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
        health={health}
      />

      {/* Hero only on the landing state */}
      {phase === "idle" && (
        <section className="hero">
          <h2>
            See how an image becomes a <span className="grad">diagnosis signal</span>
          </h2>
          <p>
            Upload a dermoscopic skin-lesion image and watch it flow through every stage of
            the pipeline — segmentation, adaptive cropping, hair removal, and a hybrid
            ResNet50 + Vision Transformer classifier — with the real output of each step.
          </p>
          <div className="flowchips" aria-hidden="true">
            {FLOW.map((label, i) => (
              <span key={label} style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                <span className="flowchips__item">{label}</span>
                {i < FLOW.length - 1 && (
                  <span className="flowchips__arrow">
                    <ArrowRight size={15} />
                  </span>
                )}
              </span>
            ))}
          </div>
        </section>
      )}

      {/* Upload */}
      {phase === "idle" && (
        <section style={{ marginTop: 8 }}>
          <Dropzone onFile={onFile} error={error} />
        </section>
      )}

      {/* Preview + analyze */}
      {phase === "preview" && (
        <section>
          <div className="card preview">
            <div className="preview__imgwrap">
              <img src={previewUrl} alt="Selected lesion preview" />
            </div>
            <div className="preview__panel">
              <h3>Ready to analyze</h3>
              <div className="meta-list">
                <div className="meta-row">
                  <span className="k">File</span>
                  <span className="v" title={fileMeta?.name}>
                    {fileMeta?.name?.length > 22
                      ? fileMeta.name.slice(0, 19) + "…"
                      : fileMeta?.name}
                  </span>
                </div>
                <div className="meta-row">
                  <span className="k">Dimensions</span>
                  <span className="v">{fileMeta?.dims}</span>
                </div>
                <div className="meta-row">
                  <span className="k">Size</span>
                  <span className="v">{fileMeta?.size}</span>
                </div>
                <div className="meta-row">
                  <span className="k">Format</span>
                  <span className="v">{fileMeta?.type}</span>
                </div>
              </div>
              <div className="btn-row">
                <button className="btn btn--primary" onClick={analyze}>
                  Run pipeline <ArrowRight size={17} />
                </button>
                <button className="btn btn--ghost" onClick={reset} aria-label="Choose a different image">
                  <Refresh size={16} />
                </button>
              </div>
              {error && (
                <div className="error-banner" role="alert" style={{ marginTop: 14 }}>
                  {error}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Processing */}
      {phase === "processing" && (
        <section>
          <ProcessingOverlay previewUrl={previewUrl} />
        </section>
      )}

      {/* Results */}
      {phase === "done" && result && (
        <section className="results">
          <div>
            <div className="section-head">
              <div>
                <h3>Classification Result</h3>
                <div className="sub">Final output of the hybrid classifier</div>
              </div>
              <button className="btn btn--ghost" onClick={reset}>
                <Refresh size={16} /> New image
              </button>
            </div>
            <ResultPanel result={result.result} />

            <div className="timing" style={{ marginTop: 16 }}>
              <div className="timing__item">
                <span className="timing__val">{result.timing.total_ms} ms</span>
                <span className="timing__key">Total</span>
              </div>
              <div className="timing__item">
                <span className="timing__val">{result.timing.segmentation_ms} ms</span>
                <span className="timing__key">Segmentation</span>
              </div>
              <div className="timing__item">
                <span className="timing__val">{result.timing.classification_ms} ms</span>
                <span className="timing__key">Classification</span>
              </div>
              <div className="timing__item">
                <span className="timing__val">{(result.device || "").toUpperCase()}</span>
                <span className="timing__key">Device</span>
              </div>
            </div>
          </div>

          <div>
            <div className="section-head">
              <div>
                <h3>Pipeline Breakdown</h3>
                <div className="sub">Click any stage to inspect · or take the walkthrough</div>
              </div>
              <button
                className="btn btn--ghost"
                onClick={() => setLightbox({ index: 0, playing: true })}
              >
                <Play size={15} /> Walkthrough
              </button>
            </div>
            <div className="stage-grid">
              {result.stages.map((stage, i) => (
                <StageCard
                  key={stage.id}
                  stage={stage}
                  index={i}
                  delay={i * 0.1}
                  onOpen={(idx) => setLightbox({ index: idx, playing: false })}
                />
              ))}
            </div>
          </div>

          {lightbox && (
            <Lightbox
              stages={result.stages}
              initialIndex={lightbox.index}
              startPlaying={lightbox.playing}
              onClose={() => setLightbox(null)}
            />
          )}
        </section>
      )}

      <footer className="footer">
        <p>
          Melanoma Pipeline Explorer · U-Net + ResNet50/ViT hybrid · Research demo, not for
          clinical use.
        </p>
      </footer>
    </div>
  );
}
