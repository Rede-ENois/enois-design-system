import { ImageOff, Loader2 } from "lucide-react";

import { cn } from "../../lib/utils.js";
import { useMessages } from "../../messages/messages-context.js";
import type { ImagePreviewProps } from "../../types/patterns/image-editor/image-preview-props.js";

export function ImagePreview({ previewUrl, loading, error, className }: ImagePreviewProps) {
  const messages = useMessages().imagePreview;
  return (
    <div
      className={cn(
        "flex min-h-56 flex-col items-center justify-center gap-2 rounded-xl border border-border-soft bg-surface-1 p-3",
        className,
      )}
    >
      <p className="text-xs font-medium text-text-subtle">{messages.title}</p>
      {loading ? (
        <div role="status" className="flex items-center gap-2 text-sm text-text-subtle">
          <Loader2 aria-hidden className="h-4 w-4 animate-spin" />

          <span>{messages.loading}</span>
        </div>
      ) : error ? (
        <div role="alert" className="flex items-center gap-2 text-sm text-destructive">
          <ImageOff aria-hidden className="h-4 w-4" />

          <span>{messages.error}</span>
        </div>
      ) : previewUrl ? (
        <img
          src={previewUrl}
          alt={messages.title}
          className="max-h-[52vh] max-w-full rounded-lg object-contain"
        />
      ) : null}
    </div>
  );
}
