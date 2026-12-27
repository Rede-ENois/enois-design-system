export type ScreenOrientationLike = {
  lock?: (orientation: string) => Promise<void> | void;
  unlock?: () => void;
};
