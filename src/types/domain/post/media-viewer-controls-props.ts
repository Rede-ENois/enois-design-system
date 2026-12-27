import type { MediaViewerLabels } from "./media-viewer-labels.js";

export type MediaViewerControlsProps = {
  labels: MediaViewerLabels;
  kind: "image" | "video";
  index: number;
  total: number;
  zoom: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetZoom: () => void;
  fullscreen: boolean;
  onToggleFullscreen: () => void;
  landscape: boolean;
  onToggleLandscape: () => void;
  muted: boolean;
  onToggleMute: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onClose: () => void;
};
