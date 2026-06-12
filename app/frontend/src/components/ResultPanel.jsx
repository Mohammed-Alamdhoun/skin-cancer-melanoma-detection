import { useEffect, useState } from "react";
import { Check, Alert } from "./Icons.jsx";

const COPY = {
  benign: {
    title: "Likely Benign",
    text: "The classifier did not find features strongly associated with melanoma. This is a decision-support signal, not a diagnosis — clinical correlation is always advised.",
  },
  malignant: {
    title: "Suspicious for Melanoma",
    text: "The classifier detected features consistent with melanoma. This is a decision-support signal, not a diagnosis — prompt evaluation by a dermatologist is recommended.",
  },
};

function Gauge({ value, tone }) {
  const r = 78;
  const c = 2 * Math.PI * r;
  const [offset, setOffset] = useState(c);

  useEffect(() => {
    const t = setTimeout(() => setOffset(c * (1 - value)), 80);
    return () => clearTimeout(t);
  }, [value, c]);

  const color = tone === "malignant" ? "var(--malignant)" : "var(--benign)";

  return (
    <div className="gauge">
      <svg width="180" height="180" role="img" aria-label={`Confidence ${(value * 100).toFixed(1)}%`}>
        <circle cx="90" cy="90" r={r} fill="none" stroke="var(--surface-3)" strokeWidth="13" />
        <circle
          cx="90"
          cy="90"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="13"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 1.1s cubic-bezier(0.22, 1, 0.36, 1)" }}
        />
      </svg>
      <div className="gauge__center">
        <span className="gauge__pct" style={{ color }}>
          {(value * 100).toFixed(1)}%
        </span>
        <span className="gauge__label">Confidence</span>
      </div>
    </div>
  );
}

function ProbabilityBars({ probabilities }) {
  const entries = Object.entries(probabilities); // [["benign", x], ["malignant", y]]
  const [widths, setWidths] = useState(entries.map(() => 0));

  useEffect(() => {
    const t = setTimeout(() => setWidths(entries.map(([, v]) => v)), 120);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="probs">
      {entries.map(([name, value], i) => (
        <div className="prob" key={name}>
          <span className="prob__name">{name}</span>
          <span className="prob__track">
            <span
              className={`prob__fill ${name}`}
              style={{ width: `${widths[i] * 100}%` }}
            />
          </span>
          <span className="prob__val">{(value * 100).toFixed(1)}%</span>
        </div>
      ))}
    </div>
  );
}

export default function ResultPanel({ result }) {
  const tone = result.prediction; // "benign" | "malignant"
  const copy = COPY[tone];

  return (
    <div className={`card result-panel ${tone} animate-pop`}>
      <Gauge value={result.confidence} tone={tone} />

      <div className="verdict">
        <span className={`verdict__badge ${tone}`}>
          {tone === "malignant" ? <Alert size={18} /> : <Check size={18} />}
          {result.prediction}
        </span>
        <h4>{copy.title}</h4>
        <p>{copy.text}</p>

        <ProbabilityBars probabilities={result.probabilities} />

        <div className="disclaimer">
          <Alert size={16} />
          <span>
            Research demonstration only. This tool is not a medical device and must not be
            used for actual diagnosis or treatment decisions.
          </span>
        </div>
      </div>
    </div>
  );
}
