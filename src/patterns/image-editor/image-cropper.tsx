import { FlipHorizontal2, FlipVertical2, RotateCcw, RotateCw } from "lucide-react";

import { useMessages } from "../../messages/messages-context.js";
import type { ImageCropperProps } from "../../types/patterns/image-editor/image-cropper-props.js";
import type { ImageEditorAspectPreset } from "../../types/patterns/image-editor/image-editor-aspect-preset.js";
import type { ImageEditorOutputSize } from "../../types/patterns/image-editor/image-editor-output-size.js";
import { Button } from "../../ui/button.js";

const ASPECTS: ImageEditorAspectPreset[] = ["free", "1:1", "4:3", "3:4", "16:9", "9:16", "custom"];

const OUTPUT_SIZES: ImageEditorOutputSize[] = ["original", "2048", "1080", "720", "512"];

const selectClass =
  "h-9 w-full rounded-lg border border-border-soft bg-surface-card px-2 text-sm text-text-strong outline-none focus-visible:ring-2 focus-visible:ring-ring";

export function ImageCropper({
  aspect,
  customAspectWidth,
  customAspectHeight,
  zoom,
  rotation: _rotation,
  flipHorizontal,
  flipVertical,
  outputSize,
  onAspectChange,
  onCustomAspectChange,
  onZoomChange,
  onRotate,
  onFlipHorizontal,
  onFlipVertical,
  onOutputSizeChange,
  className,
}: ImageCropperProps) {
  const messages = useMessages().imageCropper;
  const aspectLabels: Record<ImageEditorAspectPreset, string> = {
    free: messages.aspectOptions.free,
    "1:1": messages.aspectOptions.square,
    "4:3": messages.aspectOptions.fourThree,
    "3:4": messages.aspectOptions.threeFour,
    "16:9": messages.aspectOptions.sixteenNine,
    "9:16": messages.aspectOptions.nineSixteen,
    custom: messages.aspectOptions.custom,
  };
  const outputLabels: Record<ImageEditorOutputSize, string> = {
    original: messages.outputOptions.original,
    "2048": messages.outputOptions.max2048,
    "1080": messages.outputOptions.max1080,
    "720": messages.outputOptions.max720,
    "512": messages.outputOptions.max512,
  };
  return (
    <div className={className ? `space-y-3 ${className}` : "space-y-3"}>
      <label className="block space-y-1">
        <span className="text-xs font-medium text-text-strong">{messages.aspect}</span>

        <select
          value={aspect}
          aria-label={messages.aspect}
          onChange={(event) => onAspectChange(event.target.value as ImageEditorAspectPreset)}
          className={selectClass}
        >
          {ASPECTS.map((item) => (
            <option key={item} value={item}>
              {aspectLabels[item]}
            </option>
          ))}
        </select>
      </label>

      {aspect === "custom" ? (
        <div className="grid grid-cols-2 gap-2">
          <label className="block space-y-1">
            <span className="text-xs font-medium text-text-strong">{messages.customWidth}</span>

            <input
              type="number"
              min={1}
              max={100}
              value={customAspectWidth}
              aria-label={messages.customWidth}
              onChange={(event) =>
                onCustomAspectChange(
                  Math.max(1, Number(event.target.value) || 1),
                  customAspectHeight,
                )
              }
              className={selectClass}
            />
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-medium text-text-strong">{messages.customHeight}</span>

            <input
              type="number"
              min={1}
              max={100}
              value={customAspectHeight}
              aria-label={messages.customHeight}
              onChange={(event) =>
                onCustomAspectChange(
                  customAspectWidth,
                  Math.max(1, Number(event.target.value) || 1),
                )
              }
              className={selectClass}
            />
          </label>
        </div>
      ) : null}

      <label className="block space-y-1">
        <span className="flex items-center justify-between text-xs font-medium text-text-strong">
          <span>{messages.zoom}</span>

          <span className="tabular-nums text-text-subtle">{zoom.toFixed(1)}</span>
        </span>

        <input
          type="range"
          min={1}
          max={4}
          step={0.05}
          value={zoom}
          aria-label={messages.zoom}
          onChange={(event) => onZoomChange(Number(event.target.value))}
          className="h-2 w-full cursor-pointer accent-primary"
        />
      </label>

      <div className="grid grid-cols-2 gap-1.5">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="rounded-full"
          aria-label={messages.rotateLeft}
          title={messages.rotateLeft}
          onClick={() => onRotate("left")}
        >
          <RotateCcw aria-hidden className="h-3.5 w-3.5" />

          <span className="truncate">{messages.rotateLeft}</span>
        </Button>

        <Button
          type="button"
          variant="outline"
          size="sm"
          className="rounded-full"
          aria-label={messages.rotateRight}
          title={messages.rotateRight}
          onClick={() => onRotate("right")}
        >
          <RotateCw aria-hidden className="h-3.5 w-3.5" />

          <span className="truncate">{messages.rotateRight}</span>
        </Button>

        <Button
          type="button"
          variant="outline"
          size="sm"
          className="rounded-full"
          aria-label={messages.flipHorizontal}
          aria-pressed={flipHorizontal}
          title={messages.flipHorizontal}
          onClick={onFlipHorizontal}
        >
          <FlipHorizontal2 aria-hidden className="h-3.5 w-3.5" />

          <span className="truncate">{messages.flipHorizontal}</span>
        </Button>

        <Button
          type="button"
          variant="outline"
          size="sm"
          className="rounded-full"
          aria-label={messages.flipVertical}
          aria-pressed={flipVertical}
          title={messages.flipVertical}
          onClick={onFlipVertical}
        >
          <FlipVertical2 aria-hidden className="h-3.5 w-3.5" />

          <span className="truncate">{messages.flipVertical}</span>
        </Button>
      </div>

      <label className="block space-y-1">
        <span className="text-xs font-medium text-text-strong">{messages.outputSize}</span>

        <select
          value={outputSize}
          aria-label={messages.outputSize}
          onChange={(event) => onOutputSizeChange(event.target.value as ImageEditorOutputSize)}
          className={selectClass}
        >
          {OUTPUT_SIZES.map((item) => (
            <option key={item} value={item}>
              {outputLabels[item]}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
