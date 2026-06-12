import { Sun, Moon, Brain, Cpu } from "./Icons.jsx";

export default function Header({ theme, onToggleTheme, health }) {
  const ready = health?.status === "ready";
  const offline = health?.status === "offline";
  const pillClass = ready ? "ready" : offline ? "offline" : "";
  const pillText = ready
    ? `Model ready · ${(health.device || "").toUpperCase()}`
    : offline
    ? "Backend offline"
    : "Connecting…";

  return (
    <header className="header">
      <div className="brand">
        <div className="brand__logo" aria-hidden="true">
          <Brain size={26} />
        </div>
        <div>
          <div className="brand__title">Melanoma Pipeline Explorer</div>
          <div className="brand__sub">
            U-Net segmentation · ResNet50 + ViT hybrid classifier
          </div>
        </div>
      </div>

      <div className="header__right">
        <span className={`device-pill ${pillClass}`} title={pillText}>
          <span className="dot" />
          <Cpu size={14} />
          {pillText}
        </span>
        <button
          className="theme-toggle"
          onClick={onToggleTheme}
          aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
        >
          {theme === "dark" ? <Sun size={20} /> : <Moon size={20} />}
        </button>
      </div>
    </header>
  );
}
