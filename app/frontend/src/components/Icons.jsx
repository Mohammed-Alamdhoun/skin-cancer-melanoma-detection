// Inline SVG icon set (no icon-library dependency). Each accepts a `size` prop.
const S = ({ size = 20, children, ...rest }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    {...rest}
  >
    {children}
  </svg>
);

export const Sun = (p) => (
  <S {...p}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
  </S>
);

export const Moon = (p) => (
  <S {...p}>
    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
  </S>
);

export const Upload = (p) => (
  <S {...p}>
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <path d="M17 8l-5-5-5 5" />
    <path d="M12 3v12" />
  </S>
);

export const ImageIcon = (p) => (
  <S {...p}>
    <rect x="3" y="3" width="18" height="18" rx="2" />
    <circle cx="9" cy="9" r="2" />
    <path d="M21 15l-5-5L5 21" />
  </S>
);

export const Scan = (p) => (
  <S {...p}>
    <path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2" />
    <circle cx="12" cy="12" r="3.2" />
  </S>
);

export const Crop = (p) => (
  <S {...p}>
    <path d="M6 2v14a2 2 0 0 0 2 2h14" />
    <path d="M2 6h14a2 2 0 0 1 2 2v14" />
  </S>
);

export const Sparkle = (p) => (
  <S {...p}>
    <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z" />
    <path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15z" />
  </S>
);

export const Frame = (p) => (
  <S {...p}>
    <rect x="4" y="4" width="16" height="16" rx="2" />
    <path d="M4 9h16M9 4v16" />
  </S>
);

export const Brain = (p) => (
  <S {...p}>
    <path d="M9.5 2A2.5 2.5 0 0 0 7 4.5v.5a2.5 2.5 0 0 0-2 4 2.5 2.5 0 0 0 .5 4.5A2.5 2.5 0 0 0 8 18a2.5 2.5 0 0 0 4 0V4.5A2.5 2.5 0 0 0 9.5 2z" />
    <path d="M14.5 2A2.5 2.5 0 0 1 17 4.5v.5a2.5 2.5 0 0 1 2 4 2.5 2.5 0 0 1-.5 4.5A2.5 2.5 0 0 1 16 18" />
  </S>
);

export const Refresh = (p) => (
  <S {...p}>
    <path d="M3 12a9 9 0 0 1 15-6.7L21 8" />
    <path d="M21 3v5h-5" />
    <path d="M21 12a9 9 0 0 1-15 6.7L3 16" />
    <path d="M3 21v-5h5" />
  </S>
);

export const Alert = (p) => (
  <S {...p}>
    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
    <path d="M12 9v4M12 17h.01" />
  </S>
);

export const Check = (p) => (
  <S {...p}>
    <path d="M20 6L9 17l-5-5" />
  </S>
);

export const Cpu = (p) => (
  <S {...p}>
    <rect x="4" y="4" width="16" height="16" rx="2" />
    <rect x="9" y="9" width="6" height="6" />
    <path d="M9 2v2M15 2v2M9 20v2M15 20v2M2 9h2M2 15h2M20 9h2M20 15h2" />
  </S>
);

export const ArrowRight = (p) => (
  <S {...p}>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </S>
);

export const Crosshair = (p) => (
  <S {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 2v4M12 18v4M2 12h4M18 12h4" />
    <circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none" />
  </S>
);

export const Maximize = (p) => (
  <S {...p}>
    <path d="M8 3H5a2 2 0 0 0-2 2v3M16 3h3a2 2 0 0 1 2 2v3M21 16v3a2 2 0 0 1-2 2h-3M3 16v3a2 2 0 0 0 2 2h3" />
  </S>
);

export const ChevronLeft = (p) => (
  <S {...p}>
    <path d="M15 18l-6-6 6-6" />
  </S>
);

export const ChevronRight = (p) => (
  <S {...p}>
    <path d="M9 18l6-6-6-6" />
  </S>
);

export const X = (p) => (
  <S {...p}>
    <path d="M18 6L6 18M6 6l12 12" />
  </S>
);

export const Play = (p) => (
  <S {...p}>
    <path d="M6 4l14 8-14 8V4z" fill="currentColor" stroke="none" />
  </S>
);

export const Pause = (p) => (
  <S {...p}>
    <path d="M7 4h3v16H7zM14 4h3v16h-3z" fill="currentColor" stroke="none" />
  </S>
);

export const Layers = (p) => (
  <S {...p}>
    <path d="M12 2L2 7l10 5 10-5-10-5z" />
    <path d="M2 12l10 5 10-5M2 17l10 5 10-5" />
  </S>
);

export const Activity = (p) => (
  <S {...p}>
    <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
  </S>
);

export const Plus = (p) => (
  <S {...p}>
    <path d="M12 5v14M5 12h14" />
  </S>
);

// Map a pipeline stage id to its icon.
export function stageIcon(id, size = 16) {
  switch (id) {
    case "input":
      return <ImageIcon size={size} />;
    case "segmentation":
      return <Scan size={size} />;
    case "localization":
      return <Crosshair size={size} />;
    case "crop":
      return <Crop size={size} />;
    case "hair_removal":
      return <Sparkle size={size} />;
    case "resize":
      return <Frame size={size} />;
    default:
      return <ImageIcon size={size} />;
  }
}
