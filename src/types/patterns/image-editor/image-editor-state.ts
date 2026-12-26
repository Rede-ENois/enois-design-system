import type { ImageEditorAdjustments } from "./image-editor-adjustments.js";
import type { ImageEditorAnnotation } from "./image-editor-annotation.js";
import type { ImageEditorAspectPreset } from "./image-editor-aspect-preset.js";
import type { ImageEditorCropRect } from "./image-editor-crop-rect.js";
import type { ImageEditorOutputSize } from "./image-editor-output-size.js";

export type ImageEditorState = {
  crop: ImageEditorCropRect;
  aspect: ImageEditorAspectPreset;
  customAspectWidth: number;
  customAspectHeight: number;
  rotation: 0 | 90 | 180 | 270;
  flipHorizontal: boolean;
  flipVertical: boolean;
  adjustments: ImageEditorAdjustments;
  annotations: ImageEditorAnnotation[];
  backgroundRemoved: boolean;
  backgroundTolerance: number;
  outputSize: ImageEditorOutputSize;
};
