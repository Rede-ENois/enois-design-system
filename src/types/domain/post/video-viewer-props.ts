export type VideoViewerProps = {
  src: string;
  muted: boolean;
  onMutedChange: (muted: boolean) => void;
  initialTime?: number;
  videoRef: { current: HTMLVideoElement | null };
};
