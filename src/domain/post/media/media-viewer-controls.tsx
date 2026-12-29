import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  RectangleHorizontal,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";

import { cn } from "../../../lib/utils.js";
import type { MediaViewerControlsProps } from "../../../types/domain/post/media-viewer-controls-props.js";

import { zoomPercent } from "./media-viewer-geometry.js";

const STEP_CLASS =
  "grid size-11 place-items-center rounded-full bg-black/70 text-white backdrop-blur transition hover:bg-black/90 active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white disabled:opacity-40";

const CONTROL_CLASS =
  "pointer-events-auto grid size-9 place-items-center rounded-full text-white transition hover:bg-white/20 active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white";

export function MediaViewerControls({
  labels,
  kind,
  index,
  total,
  zoom,
  onZoomIn,
  onZoomOut,
  onResetZoom,
  fullscreen,
  onToggleFullscreen,
  landscape,
  onToggleLandscape,
  muted,
  onToggleMute,
  onPrevious,
  onNext,
  onClose,
}: MediaViewerControlsProps) {
  const percent = zoomPercent(zoom);
  return (
    <>
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-2 bg-gradient-to-b from-black/75 to-transparent p-3 text-white">
        <div className="pointer-events-auto flex items-center gap-2">
          {total > 1 ? (
            <span
              data-testid="media-viewer-counter"
              aria-hidden="true"
              className="rounded-full bg-black/60 px-2.5 py-1 text-xs font-medium tabular-nums text-white backdrop-blur"
            >
              {index + 1}/{total}
            </span>
          ) : null}

          <p role="status" className="sr-only">
            {labels.position(index + 1, total)}
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label={labels.close}
          title={labels.close}
          className={CONTROL_CLASS}
        >
          <X className="size-5" aria-hidden="true" />
        </button>
      </div>

      {total > 1 ? (
        <>
          <button
            type="button"
            onClick={onPrevious}
            aria-label={labels.previous}
            title={labels.previous}
            className={cn("absolute left-2 top-1/2 z-10 -translate-y-1/2", STEP_CLASS)}
          >
            <ChevronLeft className="size-5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onNext}
            aria-label={labels.next}
            title={labels.next}
            className={cn("absolute right-2 top-1/2 z-10 -translate-y-1/2", STEP_CLASS)}
          >
            <ChevronRight className="size-5" aria-hidden="true" />
          </button>
        </>
      ) : null}

      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex justify-center bg-gradient-to-t from-black/80 to-transparent p-3 text-white">
        <div className="pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-1 rounded-full bg-black/60 px-2 py-1.5 text-white backdrop-blur">
          {kind === "video" ? (
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? labels.unmute : labels.mute}
              title={muted ? labels.unmute : labels.mute}
              className={CONTROL_CLASS}
            >
              {muted ? (
                <VolumeX className="size-4" aria-hidden="true" />
              ) : (
                <Volume2 className="size-4" aria-hidden="true" />
              )}
            </button>
          ) : null}

          {kind === "image" ? (
            <>
              <button
                type="button"
                onClick={onZoomOut}
                aria-label={labels.zoomOut}
                title={labels.zoomOut}
                className={CONTROL_CLASS}
              >
                <Minus className="size-4" aria-hidden="true" />
              </button>

              <span
                data-testid="media-viewer-zoom"
                className="min-w-20 px-1 text-center text-xs font-medium tabular-nums"
              >
                {labels.zoomLevel(percent)}
              </span>

              <button
                type="button"
                onClick={onResetZoom}
                aria-label={labels.resetZoom}
                title={labels.resetZoom}
                className={CONTROL_CLASS}
              >
                <RotateCcw className="size-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={onZoomIn}
                aria-label={labels.zoomIn}
                title={labels.zoomIn}
                className={CONTROL_CLASS}
              >
                <Plus className="size-4" aria-hidden="true" />
              </button>
            </>
          ) : null}

          <button
            type="button"
            onClick={onToggleLandscape}
            aria-label={landscape ? labels.exitLandscape : labels.landscape}
            title={landscape ? labels.exitLandscape : labels.landscape}
            aria-pressed={landscape}
            className={cn(CONTROL_CLASS, landscape && "bg-white/20")}
          >
            <RectangleHorizontal className="size-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onToggleFullscreen}
            aria-label={fullscreen ? labels.exitFullscreen : labels.fullscreen}
            title={fullscreen ? labels.exitFullscreen : labels.fullscreen}
            aria-pressed={fullscreen}
            className={cn(CONTROL_CLASS, fullscreen && "bg-white/20")}
          >
            {fullscreen ? (
              <Minimize2 className="size-4" aria-hidden="true" />
            ) : (
              <Maximize2 className="size-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    </>
  );
}
