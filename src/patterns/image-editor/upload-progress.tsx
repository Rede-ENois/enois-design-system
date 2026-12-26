import { cn } from "../../lib/utils.js";
import { useMessages } from "../../messages/messages-context.js";
import type { UploadProgressProps } from "../../types/patterns/image-editor/upload-progress-props.js";

export function UploadProgress({ value, label, className }: UploadProgressProps) {
  const messages = useMessages().uploadProgress;
  const clamped = Math.min(100, Math.max(0, Math.round(value)));
  return (
    <div className={cn("space-y-1", className)}>
      <div className="flex items-center justify-between gap-2 text-xs text-text-subtle">
        <span>{label ?? messages.label}</span>

        <span>{messages.percent(clamped)}</span>
      </div>

      <div
        role="progressbar"
        aria-label={label ?? messages.label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={clamped}
        className="h-2 w-full overflow-hidden rounded-full bg-muted"
      >
        <div
          className="h-full w-[var(--progress)] rounded-full bg-primary transition-[width]"
          style={{ "--progress": `${clamped}%` }}
          data-progress={clamped}
        />
      </div>
    </div>
  );
}
