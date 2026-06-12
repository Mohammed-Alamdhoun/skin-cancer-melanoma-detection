import { useRef, useState } from "react";
import { Upload, Alert } from "./Icons.jsx";

const ACCEPTED = ["image/jpeg", "image/png", "image/webp", "image/bmp", "image/tiff"];
const MAX_BYTES = 15 * 1024 * 1024;

export default function Dropzone({ onFile, error }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [localError, setLocalError] = useState("");

  const validateAndSend = (file) => {
    setLocalError("");
    if (!file) return;
    if (!ACCEPTED.includes(file.type)) {
      setLocalError("Unsupported format. Please use JPG, PNG, WebP, BMP, or TIFF.");
      return;
    }
    if (file.size > MAX_BYTES) {
      setLocalError("File is too large (max 15 MB).");
      return;
    }
    onFile(file);
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    validateAndSend(e.dataTransfer.files?.[0]);
  };

  const openPicker = () => inputRef.current?.click();

  const onKeyDown = (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openPicker();
    }
  };

  const shownError = error || localError;

  return (
    <div>
      <div
        className={`dropzone ${dragging ? "dragging" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        onClick={openPicker}
        onKeyDown={onKeyDown}
        role="button"
        tabIndex={0}
        aria-label="Upload an image: drag and drop, or activate to browse files"
      >
        <div className="dropzone__icon" aria-hidden="true">
          <Upload size={30} />
        </div>
        <div className="dropzone__title">Drop a dermoscopic image here</div>
        <div className="dropzone__hint">or click to browse your files</div>
        <span className="dropzone__btn" aria-hidden="true">
          <Upload size={16} /> Choose image
        </span>
        <div className="dropzone__formats">JPG · PNG · WebP · BMP · TIFF — up to 15&nbsp;MB</div>

        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED.join(",")}
          className="visually-hidden"
          onChange={(e) => validateAndSend(e.target.files?.[0])}
          tabIndex={-1}
        />
      </div>

      {shownError && (
        <div className="error-banner" role="alert">
          <Alert size={18} />
          {shownError}
        </div>
      )}
    </div>
  );
}
