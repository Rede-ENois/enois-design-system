export type BackgroundRemovalProps = {
  removed: boolean;
  tolerance: number;
  busy: boolean;
  error: string | null;
  onToleranceChange: (tolerance: number) => void;
  onApply: () => void;
  onUndo: () => void;
  className?: string;
};
