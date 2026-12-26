import { useMessages } from "../../messages/messages-context.js";
import type { ImageEditorDialogProps } from "../../types/patterns/image-editor/image-editor-dialog-props.js";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../../ui/dialog.js";

import { ImageEditor } from "./image-editor.js";

export function ImageEditorDialog({
  open,
  onOpenChange,
  imageSrc,
  sourceMimeType,
  fileName,
  onConfirm,
  onCancel,
}: ImageEditorDialogProps) {
  const messages = useMessages().imageEditor;
  const handleOpenChange = (next: boolean) => {
    if (!next) {
      onCancel?.();
      onOpenChange(false);
      return;
    }
    onOpenChange(true);
  };
  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[96dvh] w-[calc(100vw-1rem)] max-w-5xl grid-cols-1 gap-0 overflow-y-auto p-3 sm:p-5">
        <DialogHeader className="sr-only">
          <DialogTitle>{messages.title}</DialogTitle>

          <DialogDescription>{messages.tabsLabel}</DialogDescription>
        </DialogHeader>

        <ImageEditor
          key={imageSrc}
          imageSrc={imageSrc}
          sourceMimeType={sourceMimeType}
          fileName={fileName}
          onCancel={() => {
            onCancel?.();
            onOpenChange(false);
          }}
          onConfirm={async (blob) => {
            await onConfirm(blob);
            onOpenChange(false);
          }}
        />
      </DialogContent>
    </Dialog>
  );
}
