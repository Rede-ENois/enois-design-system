export type ImageEditorDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  imageSrc: string;
  sourceMimeType?: string;
  fileName?: string;
  onConfirm: (blob: Blob) => Promise<void> | void;
  onCancel?: () => void;
};
