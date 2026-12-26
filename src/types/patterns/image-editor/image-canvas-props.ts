import type { ImageEditorAnnotation } from "./image-editor-annotation.js";
import type { ImageEditorCropRect } from "./image-editor-crop-rect.js";
import type { ImageEditorImageSize } from "./image-editor-image-size.js";
import type { ImageEditorState } from "./image-editor-state.js";
import type { ImageEditorTool } from "./image-editor-tool.js";

export type ImageCanvasProps = {
  imageSrc: string;
  imageSize: ImageEditorImageSize;
  state: ImageEditorState;
  activeTool: ImageEditorTool;
  color: string;
  strokeWidth: number;
  text: string;
  draftAnnotation: ImageEditorAnnotation | null;
  onCropChange: (crop: ImageEditorCropRect) => void;
  onStartAnnotation: (point: { x: number; y: number }) => void;
  onMoveAnnotation: (point: { x: number; y: number }) => void;
  onFinishAnnotation: () => void;
  className?: string;
};
