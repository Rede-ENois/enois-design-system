import type { ImageEditorState } from "./image-editor-state.js";

export type ImageEditorHistory = {
  past: ImageEditorState[];
  present: ImageEditorState;
  future: ImageEditorState[];
};
