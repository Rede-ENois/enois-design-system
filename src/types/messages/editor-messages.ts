import type { RichTextFormat } from "../lib/rich-text/rich-text-format.js";

export type EditorMessages = {
  richTextToolbar: { actions: Record<RichTextFormat, string>; emoji: string; menu: string };
  htmlEditor: { editHtml: string; preview: string; previewLabel: string; savedPreview: string };
  imageCropDialog: {
    loading: string;
    unsupported: string;
    saveError: string;
    zoom: string;
    cancel: string;
    save: string;
    saving: string;
  };
  imageEditor: {
    title: string;
    loading: string;
    unsupported: string;
    exportError: string;
    saveError: string;
    cancel: string;
    confirm: string;
    confirming: string;
    preview: string;
    backToEdit: string;
    undo: string;
    redo: string;
    reset: string;
    history: string;
    tabsLabel: string;
    tabs: { crop: string; adjust: string; background: string; draw: string };
  };
  imageCropper: {
    aspect: string;
    aspectOptions: {
      free: string;
      square: string;
      fourThree: string;
      threeFour: string;
      sixteenNine: string;
      nineSixteen: string;
      custom: string;
    };
    customWidth: string;
    customHeight: string;
    zoom: string;
    rotateLeft: string;
    rotateRight: string;
    flipHorizontal: string;
    flipVertical: string;
    outputSize: string;
    outputOptions: {
      original: string;
      max2048: string;
      max1080: string;
      max720: string;
      max512: string;
    };
  };
  drawingToolbar: {
    toolsLabel: string;
    tools: {
      freehand: string;
      line: string;
      arrow: string;
      rectangle: string;
      ellipse: string;
      text: string;
    };
    color: string;
    strokeWidth: string;
    textPlaceholder: string;
    clear: string;
    hint: string;
  };
  backgroundRemoval: {
    title: string;
    description: string;
    tolerance: string;
    apply: string;
    applying: string;
    undo: string;
    applied: string;
    error: string;
  };
  imageAdjustmentPanel: {
    brightness: string;
    contrast: string;
    saturation: string;
    exposure: string;
    reset: string;
  };
  imagePreview: {
    title: string;
    loading: string;
    error: string;
  };
  uploadProgress: { label: string; percent: (value: number) => string };
  uploadStatus: {
    labels: {
      SELECTED: string;
      EDITING: string;
      PROCESSING: string;
      UPLOADING: string;
      NSFW_REVIEW: string;
      APPROVED: string;
      REJECTED: string;
      FAILED: string;
    };
    retry: string;
  };
  nsfwFeedback: {
    title: string;
    message: string;
    lesson: string;
  };
};
