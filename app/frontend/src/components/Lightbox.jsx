import { useEffect, useRef, useState, useCallback } from "react";
import { stageIcon } from "./Icons.jsx";
import { ChevronLeft, ChevronRight, X, Play, Pause, Layers, Scan } from "./Icons.jsx";

const AUTOPLAY_MS = 2100;

// Turn a meta entry into a readable label/value pair.
function prettyKey(k) {
  return k.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}
function prettyVal(k, v) {
  if (typeof v === "boolean") return v ? "Yes" : "No";
  if (typeof v === "number") {
    if (k.includes("coverage") || k.includes("area") || k.includes("fraction")) {
      return `${(v * 100).toFixed(1)}%`;
    }
    if (k.includes("scale")) return v ? `${Math.round(v * 100)}%` : "—";
    if (k.includes("_ms") || k.includes("duration")) return `${v} ms`;
    return Number.isInteger(v) ? String(v) : v.toFixed(3);
  }
  return String(v);
}

export default function Lightbox({ stages, initialIndex = 0, startPlaying = false, onClose }) {
  const [idx, setIdx] = useState(initialIndex);
  const [playing, setPlaying] = useState(startPlaying);
  const [showMask, setShowMask] = useState(false);
  const dialogRef = useRef(null);

  const stage = stages[idx];
  const hasMask = Boolean(stage.extra_image);
  const atEnd = idx === stages.length - 1;

  const go = useCallback(
    (dir) => {
      setShowMask(false);
      setIdx((i) => Math.min(stages.length - 1, Math.max(0, i + dir)));
    },
    [stages.length]
  );

  // Autoplay walkthrough
  useEffect(() => {
    if (!playing) return undefined;
    if (atEnd) {
      setPlaying(false);
      return undefined;
    }
    const t = setTimeout(() => go(1), AUTOPLAY_MS);
    return () => clearTimeout(t);
  }, [playing, idx, atEnd, go]);

  // Keyboard controls
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === " ") {
        e.preventDefault();
        setPlaying((p) => !p);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, onClose]);

  // Move focus into the dialog on open
  useEffect(() => {
    dialogRef.current?.focus();
  }, []);

  const shownImage = hasMask && showMask ? stage.extra_image : stage.image;

  return (
    <div className="lb-backdrop" onClick={onClose} role="presentation">
      <div
        className="lb-dialog"
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={`${stage.name} — step ${idx + 1} of ${stages.length}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* header */}
        <div className="lb-head">
          <div className="lb-head__title">
            <span className="lb-step">{idx + 1}</span>
            <span className="lb-icon">{stageIcon(stage.id, 16)}</span>
            <strong>{stage.name}</strong>
            <span className="lb-count">
              {idx + 1} / {stages.length}
            </span>
          </div>
          <button className="lb-close" onClick={onClose} aria-label="Close (Esc)">
            <X size={20} />
          </button>
        </div>

        {/* image stage */}
        <div className="lb-stagewrap">
          <button
            className="lb-nav lb-nav--prev"
            onClick={() => go(-1)}
            disabled={idx === 0}
            aria-label="Previous stage (left arrow)"
          >
            <ChevronLeft size={26} />
          </button>

          <div className="lb-imaging">
            <img src={shownImage} alt={`${stage.name} ${showMask ? "mask" : "output"}`} />
            {hasMask && (
              <button
                className={`lb-toggle ${showMask ? "on" : ""}`}
                onClick={() => setShowMask((s) => !s)}
              >
                {showMask ? <Scan size={15} /> : <Layers size={15} />}
                {showMask ? "Show overlay" : `Show ${stage.extra_label?.toLowerCase() || "mask"}`}
              </button>
            )}
            <span className="lb-corner lb-corner--tl" aria-hidden="true" />
            <span className="lb-corner lb-corner--br" aria-hidden="true" />
          </div>

          <button
            className="lb-nav lb-nav--next"
            onClick={() => go(1)}
            disabled={atEnd}
            aria-label="Next stage (right arrow)"
          >
            <ChevronRight size={26} />
          </button>
        </div>

        {/* description + metadata */}
        <div className="lb-info">
          <p className="lb-desc">{stage.description}</p>
          {stage.meta && Object.keys(stage.meta).length > 0 && (
            <dl className="lb-meta">
              {Object.entries(stage.meta).map(([k, v]) => (
                <div className="lb-meta__row" key={k}>
                  <dt>{prettyKey(k)}</dt>
                  <dd>{prettyVal(k, v)}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>

        {/* controls + filmstrip */}
        <div className="lb-controls">
          <button
            className="lb-play"
            onClick={() => (atEnd ? (setIdx(0), setPlaying(true)) : setPlaying((p) => !p))}
          >
            {playing ? <Pause size={16} /> : <Play size={16} />}
            {playing ? "Pause" : atEnd ? "Replay" : "Walkthrough"}
          </button>

          <div className="lb-strip" role="tablist" aria-label="Pipeline stages">
            {stages.map((s, i) => (
              <button
                key={s.id}
                className={`lb-thumb ${i === idx ? "active" : ""}`}
                onClick={() => {
                  setShowMask(false);
                  setIdx(i);
                }}
                role="tab"
                aria-selected={i === idx}
                aria-label={`${i + 1}. ${s.name}`}
                title={s.name}
              >
                <img src={s.image} alt="" />
                <span className="lb-thumb__n">{i + 1}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
