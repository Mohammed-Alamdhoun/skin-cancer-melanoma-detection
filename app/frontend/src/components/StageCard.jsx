import { stageIcon, Maximize } from "./Icons.jsx";

// Build a small set of human-readable metric chips per stage.
function chipsFor(stage) {
  const m = stage.meta || {};
  switch (stage.id) {
    case "input":
      return [{ label: `${m.width} × ${m.height} px` }];
    case "segmentation":
      return [
        { label: `${(m.lesion_coverage * 100).toFixed(1)}% lesion` },
        { label: `${m.duration_ms} ms` },
      ];
    case "localization":
      return [
        m.padding_scale
          ? { label: `pad ${Math.round(m.padding_scale * 100)}%` }
          : { label: "full image", tone: "warn" },
        { label: `${(m.lesion_area * 100).toFixed(1)}% area` },
      ];
    case "crop":
      return [{ label: `${m.crop_width} × ${m.crop_height} px` }];
    case "hair_removal":
      return [
        m.hair_detected
          ? { label: "hair removed", tone: "warn" }
          : { label: "no hair", tone: "good" },
        { label: `${(m.hair_fraction * 100).toFixed(1)}% coverage` },
      ];
    case "resize":
      return [{ label: m.output_size }];
    default:
      return [];
  }
}

export default function StageCard({ stage, index, delay, onOpen }) {
  const chips = chipsFor(stage);

  const open = () => onOpen(index);
  const onKeyDown = (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      open();
    }
  };

  return (
    <article className="card stage" style={{ animationDelay: `${delay}s` }}>
      <div
        className="stage__imgwrap imaging"
        role="button"
        tabIndex={0}
        onClick={open}
        onKeyDown={onKeyDown}
        aria-label={`Inspect ${stage.name}`}
      >
        <span className="stage__step" aria-hidden="true">
          {index + 1}
        </span>
        <span className="stage__icon" aria-hidden="true">
          {stageIcon(stage.id, 16)}
        </span>
        <img src={stage.image} alt={`${stage.name} output`} loading="lazy" />

        {stage.extra_image && (
          <>
            <span className="stage__extra-label">{stage.extra_label}</span>
            <span className="stage__extra">
              <img src={stage.extra_image} alt={stage.extra_label || "extra output"} />
            </span>
          </>
        )}

        <span className="stage__inspect" aria-hidden="true">
          <Maximize size={18} />
          Inspect
        </span>
      </div>

      <div className="stage__body">
        <div className="stage__name">{stage.name}</div>
        <p className="stage__desc">{stage.description}</p>
        {chips.length > 0 && (
          <div className="stage__meta">
            {chips.map((c, i) => (
              <span key={i} className={`chip ${c.tone || ""}`}>
                {c.label}
              </span>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}
