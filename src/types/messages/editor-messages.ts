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
};
