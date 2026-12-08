import { useEffect, useState } from "react";
import {
  FiX,
  FiChevronLeft,
  FiChevronRight,
  FiZoomIn,
  FiZoomOut,
  FiExternalLink,
} from "react-icons/fi";
import Dialog from "./Dialog";

export default function PhotoViewer({ photos, initialIndex, onClose }) {
  const [index, setIndex] = useState(initialIndex);
  const [zoomed, setZoomed] = useState(false);
  const [failed, setFailed] = useState(false);
  const photo = photos[index];
  const move = (direction) => {
    setIndex((value) => (value + direction + photos.length) % photos.length);
    setZoomed(false);
    setFailed(false);
  };
  useEffect(() => {
    const navigate = (event) => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      setIndex(
        (value) =>
          (value + (event.key === "ArrowRight" ? 1 : -1) + photos.length) %
          photos.length,
      );
      setZoomed(false);
      setFailed(false);
    };
    document.addEventListener("keydown", navigate);
    return () => document.removeEventListener("keydown", navigate);
  }, [photos.length]);
  return (
    <Dialog className="photo-viewer" label="Photo viewer" onClose={onClose}>
      <header className="viewer-toolbar">
        <div>
          <strong>Shared moments</strong>
          <span aria-live="polite">
            Photo {index + 1} of {photos.length}
          </span>
        </div>
        <div>
          <button
            className="icon-button"
            onClick={() => setZoomed(!zoomed)}
            aria-label={zoomed ? "Zoom out" : "Zoom in"}
            aria-pressed={zoomed}
          >
            {zoomed ? <FiZoomOut /> : <FiZoomIn />}
          </button>
          <a
            className="icon-button"
            href={photo.url}
            target="_blank"
            rel="noreferrer"
            aria-label="Open original photo"
          >
            <FiExternalLink />
          </a>
          <button
            className="icon-button"
            onClick={onClose}
            aria-label="Close photo viewer"
          >
            <FiX />
          </button>
        </div>
      </header>
      <div className={`viewer-canvas ${zoomed ? "is-zoomed" : ""}`}>
        {failed ? (
          <p role="alert">
            This photo couldn’t load. Try opening the original.
          </p>
        ) : (
          <img
            key={photo.url}
            src={photo.url}
            alt={`Shared photo ${index + 1}`}
            onError={() => setFailed(true)}
          />
        )}
      </div>
      <footer className="viewer-footer">
        <button
          className="icon-button"
          disabled={photos.length < 2}
          onClick={() => move(-1)}
          aria-label="Previous photo"
        >
          <FiChevronLeft />
        </button>
        <span>
          {zoomed
            ? "Scroll to explore · Escape to close"
            : "Arrow keys to browse · Escape to close"}
        </span>
        <button
          className="icon-button"
          disabled={photos.length < 2}
          onClick={() => move(1)}
          aria-label="Next photo"
        >
          <FiChevronRight />
        </button>
      </footer>
    </Dialog>
  );
}
