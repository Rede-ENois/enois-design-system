import type { ImageEditorDrawingTool } from "./image-editor-drawing-tool.js";

export type DrawingToolbarProps = {
  tool: ImageEditorDrawingTool;
  color: string;
  strokeWidth: number;
  text: string;
  annotationCount: number;
  onToolChange: (tool: ImageEditorDrawingTool) => void;
  onColorChange: (color: string) => void;
  onStrokeWidthChange: (strokeWidth: number) => void;
  onTextChange: (text: string) => void;
  onClear: () => void;
  className?: string;
};
