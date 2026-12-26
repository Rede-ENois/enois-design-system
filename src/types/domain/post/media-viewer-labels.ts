export type MediaViewerLabels = {
  title: string;
  close: string;
  previous: string;
  next: string;
  position: (index: number, total: number) => string;
  zoomIn: string;
  zoomOut: string;
  resetZoom: string;
  zoomLevel: (percent: number) => string;
  fullscreen: string;
  exitFullscreen: string;
  landscape: string;
  exitLandscape: string;
  mute: string;
  unmute: string;
  openVideo: string;
};
