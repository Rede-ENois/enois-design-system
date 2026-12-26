import type { ImageEditorTool } from "./image-editor-tool.js";

export type ImageEditorDrawingTool = Exclude<ImageEditorTool, "move">;
