import type { ImageEditorAspectPreset } from "./image-editor-aspect-preset.js";
import type { ImageEditorCropRect } from "./image-editor-crop-rect.js";
import type { ImageEditorOutputSize } from "./image-editor-output-size.js";

export type ImageCropperProps = {
  aspect: ImageEditorAspectPreset;
  customAspectWidth: number;
  customAspectHeight: number;
  crop: ImageEditorCropRect;
  rotation: number;
  flipHorizontal: boolean;
  flipVertical: boolean;
  zoom: number;
  outputSize: ImageEditorOutputSize;
  onAspectChange: (aspect: ImageEditorAspectPreset) => void;
  onCustomAspectChange: (width: number, height: number) => void;
  onZoomChange: (zoom: number) => void;
  onRotate: (direction: "left" | "right") => void;
  onFlipHorizontal: () => void;
  onFlipVertical: () => void;
  onOutputSizeChange: (size: ImageEditorOutputSize) => void;
  className?: string;
};
