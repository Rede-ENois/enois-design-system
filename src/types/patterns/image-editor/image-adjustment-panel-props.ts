import type { ImageEditorAdjustments } from "./image-editor-adjustments.js";

export type ImageAdjustmentPanelProps = {
  adjustments: ImageEditorAdjustments;
  onChange: (adjustments: ImageEditorAdjustments) => void;
  onReset: () => void;
  className?: string;
};
