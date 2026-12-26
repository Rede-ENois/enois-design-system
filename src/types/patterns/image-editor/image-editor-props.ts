export type ImageEditorProps = {
  imageSrc: string;
  /** MIME do arquivo original: PNG/GIF/WebP preservam transparência na exportação. */
  sourceMimeType?: string;
  fileName?: string;
  onCancel: () => void;
  onConfirm: (blob: Blob) => Promise<void> | void;
  className?: string;
};
