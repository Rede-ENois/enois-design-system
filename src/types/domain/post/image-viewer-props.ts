import type { MediaViewerPoint } from "./media-viewer-point.js";

export type ImageViewerProps = {
  src: string;
  scale: number;
  pan: MediaViewerPoint;
  onScaleChange: (scale: number) => void;
  onPanChange: (pan: MediaViewerPoint) => void;
  onSwipe: (direction: -1 | 1) => void;
};
