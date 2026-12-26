import {
  AlertTriangle,
  CheckCircle2,
  Circle,
  Loader2,
  Pencil,
  ShieldCheck,
  UploadCloud,
  XCircle,
} from "lucide-react";

import { cn } from "../../lib/utils.js";
import { useMessages } from "../../messages/messages-context.js";
import type { UploadStatusProps } from "../../types/patterns/image-editor/upload-status-props.js";
import { Button } from "../../ui/button.js";

const TONE: Record<UploadStatusProps["state"], string> = {
  SELECTED: "border-border-soft bg-surface-1 text-text-subtle",
  EDITING: "border-primary/40 bg-primary-soft text-primary-text",
  PROCESSING: "border-primary/40 bg-primary-soft text-primary-text",
  UPLOADING: "border-primary/40 bg-primary-soft text-primary-text",
  NSFW_REVIEW: "border-primary/40 bg-primary-soft text-primary-text",
  APPROVED: "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  REJECTED: "border-destructive/40 bg-destructive/10 text-destructive",
  FAILED: "border-destructive/40 bg-destructive/10 text-destructive",
};

export function UploadStatus({ state, error, onRetry, className }: UploadStatusProps) {
  const messages = useMessages().uploadStatus;
  const busy = state === "PROCESSING" || state === "UPLOADING" || state === "NSFW_REVIEW";
  const Icon =
    state === "APPROVED"
      ? CheckCircle2
      : state === "REJECTED"
        ? XCircle
        : state === "FAILED"
          ? AlertTriangle
          : state === "EDITING"
            ? Pencil
            : state === "UPLOADING"
              ? UploadCloud
              : state === "NSFW_REVIEW"
                ? ShieldCheck
                : state === "SELECTED"
                  ? Circle
                  : Loader2;
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "inline-flex max-w-full items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium",
        TONE[state],
        className,
      )}
    >
      <Icon aria-hidden className={cn("h-3.5 w-3.5 shrink-0", busy && "animate-spin")} />

      <span className="truncate">{messages.labels[state]}</span>
      {error ? <span className="truncate font-normal opacity-90">{error}</span> : null}
      {state === "FAILED" && onRetry ? (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-6 rounded-full px-2 text-xs"
          onClick={onRetry}
        >
          {messages.retry}
        </Button>
      ) : null}
    </div>
  );
}
