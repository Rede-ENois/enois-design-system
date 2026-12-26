import { RotateCcw } from "lucide-react";

import { cn } from "../../lib/utils.js";
import { useMessages } from "../../messages/messages-context.js";
import type { ImageAdjustmentPanelProps } from "../../types/patterns/image-editor/image-adjustment-panel-props.js";
import { Button } from "../../ui/button.js";

const ADJUSTMENT_KEYS = ["brightness", "contrast", "saturation", "exposure"] as const;

export function ImageAdjustmentPanel({
  adjustments,
  onChange,
  onReset,
  className,
}: ImageAdjustmentPanelProps) {
  const messages = useMessages().imageAdjustmentPanel;
  const isDefault = ADJUSTMENT_KEYS.every((key) => adjustments[key] === 0);
  return (
    <div className={cn("space-y-4", className)}>
      {ADJUSTMENT_KEYS.map((key) => (
        <label key={key} className="block space-y-1.5">
          <span className="flex items-center justify-between text-xs font-medium text-text-strong">
            <span>{messages[key]}</span>

            <span className="tabular-nums text-text-subtle">{adjustments[key]}</span>
          </span>

          <input
            type="range"
            min={-100}
            max={100}
            step={1}
            value={adjustments[key]}
            aria-label={messages[key]}
            onChange={(event) => onChange({ ...adjustments, [key]: Number(event.target.value) })}
            className="h-2 w-full cursor-pointer accent-primary"
          />
        </label>
      ))}
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="w-full rounded-full"
        disabled={isDefault}
        onClick={onReset}
      >
        <RotateCcw aria-hidden className="h-3.5 w-3.5" />

        <>{messages.reset}</>
      </Button>
    </div>
  );
}
