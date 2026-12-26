import { ArrowUpRight, Circle, Minus, Pencil, Square, Trash2, Type } from "lucide-react";

import { colorInputValue } from "../../lib/image-editor/color.js";
import { cn } from "../../lib/utils.js";
import { useMessages } from "../../messages/messages-context.js";
import type { DrawingToolbarProps } from "../../types/patterns/image-editor/drawing-toolbar-props.js";
import { Button } from "../../ui/button.js";

const TOOLS = ["freehand", "line", "arrow", "rectangle", "ellipse", "text"] as const;

const TOOL_ICONS = {
  freehand: Pencil,
  line: Minus,
  arrow: ArrowUpRight,
  rectangle: Square,
  ellipse: Circle,
  text: Type,
};

export function DrawingToolbar({
  tool,
  color,
  strokeWidth,
  text,
  annotationCount,
  onToolChange,
  onColorChange,
  onStrokeWidthChange,
  onTextChange,
  onClear,
  className,
}: DrawingToolbarProps) {
  const messages = useMessages().drawingToolbar;
  return (
    <div className={cn("space-y-3", className)}>
      <div role="group" aria-label={messages.toolsLabel} className="grid grid-cols-3 gap-1.5">
        {TOOLS.map((item) => {
          const Icon = TOOL_ICONS[item];
          const active = tool === item;
          return (
            <button
              key={item}
              type="button"
              aria-label={messages.tools[item]}
              aria-pressed={active}
              title={messages.tools[item]}
              onClick={() => onToolChange(item)}
              className={cn(
                "inline-flex items-center justify-center gap-1.5 rounded-lg border px-2 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                active
                  ? "border-primary/50 bg-primary-soft text-primary-text"
                  : "border-border-soft bg-surface-1 text-text-subtle hover:bg-muted",
              )}
            >
              <Icon aria-hidden className="h-3.5 w-3.5" />

              <span className="truncate">{messages.tools[item]}</span>
            </button>
          );
        })}
      </div>

      {tool === "text" ? (
        <label className="block space-y-1">
          <span className="text-xs font-medium text-text-strong">{messages.tools.text}</span>

          <input
            type="text"
            value={text}
            maxLength={120}
            placeholder={messages.textPlaceholder}
            onChange={(event) => onTextChange(event.target.value)}
            className="h-9 w-full rounded-lg border border-border-soft bg-surface-card px-2.5 text-sm text-text-strong outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </label>
      ) : null}

      <div className="grid grid-cols-2 gap-3">
        <label className="block space-y-1">
          <span className="text-xs font-medium text-text-strong">{messages.color}</span>

          <input
            type="color"
            value={colorInputValue(color)}
            aria-label={messages.color}
            onChange={(event) => onColorChange(event.target.value)}
            className="h-9 w-full cursor-pointer rounded-lg border border-border-soft bg-surface-card p-1"
          />
        </label>

        <label className="block space-y-1">
          <span className="flex items-center justify-between text-xs font-medium text-text-strong">
            <span>{messages.strokeWidth}</span>

            <span className="tabular-nums text-text-subtle">{Math.round(strokeWidth * 1000)}</span>
          </span>

          <input
            type="range"
            min={0.002}
            max={0.06}
            step={0.002}
            value={strokeWidth}
            aria-label={messages.strokeWidth}
            onChange={(event) => onStrokeWidthChange(Number(event.target.value))}
            className="h-9 w-full cursor-pointer accent-primary"
          />
        </label>
      </div>

      <p className="text-xs leading-relaxed text-text-subtle">{messages.hint}</p>

      <Button
        type="button"
        variant="outline"
        size="sm"
        className="w-full rounded-full"
        disabled={annotationCount === 0}
        onClick={onClear}
      >
        <Trash2 aria-hidden className="h-3.5 w-3.5" />

        <>{messages.clear}</>
      </Button>
    </div>
  );
}
