import { Eraser, Loader2, Undo2 } from "lucide-react";

import { cn } from "../../lib/utils.js";
import { useMessages } from "../../messages/messages-context.js";
import type { BackgroundRemovalProps } from "../../types/patterns/image-editor/background-removal-props.js";
import { Button } from "../../ui/button.js";

export function BackgroundRemoval({
  removed,
  tolerance,
  busy,
  error,
  onToleranceChange,
  onApply,
  onUndo,
  className,
}: BackgroundRemovalProps) {
  const messages = useMessages().backgroundRemoval;
  return (
    <div className={cn("space-y-3", className)}>
      <div className="space-y-1">
        <p className="text-sm font-medium text-text-strong">{messages.title}</p>

        <p className="text-xs leading-relaxed text-text-subtle">{messages.description}</p>
      </div>

      <label className="block space-y-1.5">
        <span className="flex items-center justify-between text-xs font-medium text-text-strong">
          <span>{messages.tolerance}</span>

          <span className="tabular-nums text-text-subtle">{tolerance}</span>
        </span>

        <input
          type="range"
          min={1}
          max={80}
          step={1}
          value={tolerance}
          disabled={removed || busy}
          aria-label={messages.tolerance}
          onChange={(event) => onToleranceChange(Number(event.target.value))}
          className="h-2 w-full cursor-pointer accent-primary disabled:cursor-not-allowed disabled:opacity-50"
        />
      </label>
      {removed ? (
        <div className="space-y-2">
          <p role="status" className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
            {messages.applied}
          </p>

          <Button
            type="button"
            variant="outline"
            size="sm"
            className="w-full rounded-full"
            onClick={onUndo}
          >
            <Undo2 aria-hidden className="h-3.5 w-3.5" />

            <>{messages.undo}</>
          </Button>
        </div>
      ) : (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="w-full rounded-full"
          disabled={busy}
          onClick={onApply}
        >
          {busy ? (
            <Loader2 aria-hidden className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Eraser aria-hidden className="h-3.5 w-3.5" />
          )}
          <>{busy ? messages.applying : messages.apply}</>
        </Button>
      )}
      {error ? (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
