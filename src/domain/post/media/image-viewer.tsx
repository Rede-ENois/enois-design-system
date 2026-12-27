import { useRef } from "react";

import type { ImageViewerProps } from "../../../types/domain/post/image-viewer-props.js";
import type { MediaViewerPoint } from "../../../types/domain/post/media-viewer-point.js";

import {
  MEDIA_VIEWER_ZOOM_STEP,
  clampPan,
  pinchZoom,
  stepZoom,
  swipeDirection,
  touchDistance,
} from "./media-viewer-geometry.js";

/**
 * Imagem do visualizador: zoom por botões/scroll/pinça, arrasto quando ampliada e swipe para
 * trocar de mídia. O pan é limitado à área do palco para a imagem nunca sumir da tela.
 */
export function ImageViewer({
  src,
  scale,
  pan,
  onScaleChange,
  onPanChange,
  onSwipe,
}: ImageViewerProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ startX: number; startY: number; startPan: MediaViewerPoint } | null>(
    null,
  );
  const touchRef = useRef<{
    startX: number;
    startY: number;
    startPan: MediaViewerPoint;
    deltaX: number;
    deltaY: number;
  } | null>(null);
  const pinchRef = useRef<{ startDistance: number; startScale: number } | null>(null);

  const bounds = () => {
    const rect = stageRef.current?.getBoundingClientRect();
    return { width: rect?.width ?? 0, height: rect?.height ?? 0 };
  };

  const changeScale = (next: number) => {
    const clamped = stepZoom(next, 0);
    onScaleChange(clamped);
    if (clamped <= 1) onPanChange({ x: 0, y: 0 });
    else onPanChange(clampPan(pan, clamped, bounds()));
  };

  const handleWheel = (event: React.WheelEvent<HTMLDivElement>) => {
    event.preventDefault();
    const delta = event.deltaY < 0 ? MEDIA_VIEWER_ZOOM_STEP : -MEDIA_VIEWER_ZOOM_STEP;
    changeScale(stepZoom(scale, delta));
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "touch") return;
    if (event.button !== undefined && event.button !== 0) return;
    if (scale <= 1) return;
    dragRef.current = { startX: event.clientX, startY: event.clientY, startPan: pan };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const next = clampPan(
      {
        x: drag.startPan.x + (event.clientX - drag.startX),
        y: drag.startPan.y + (event.clientY - drag.startY),
      },
      scale,
      bounds(),
    );
    onPanChange(next);
  };

  const endDrag = () => {
    dragRef.current = null;
  };

  const handleTouchStart = (event: React.TouchEvent<HTMLDivElement>) => {
    if (event.touches.length >= 2) {
      const [first, second] = [event.touches[0], event.touches[1]];
      if (!first || !second) return;
      pinchRef.current = {
        startDistance: touchDistance(first, second),
        startScale: scale,
      };
      touchRef.current = null;
      return;
    }
    const first = event.touches[0];
    if (!first) return;
    touchRef.current = {
      startX: first.clientX,
      startY: first.clientY,
      startPan: pan,
      deltaX: 0,
      deltaY: 0,
    };
  };

  const handleTouchMove = (event: React.TouchEvent<HTMLDivElement>) => {
    if (event.touches.length >= 2 && pinchRef.current) {
      const [first, second] = [event.touches[0], event.touches[1]];
      if (!first || !second) return;
      event.preventDefault();
      const nextScale = pinchZoom(
        pinchRef.current.startScale,
        pinchRef.current.startDistance,
        touchDistance(first, second),
      );
      onScaleChange(nextScale);
      if (nextScale <= 1) onPanChange({ x: 0, y: 0 });
      return;
    }
    const touch = touchRef.current;
    const first = event.touches[0];
    if (!touch || !first) return;
    touch.deltaX = first.clientX - touch.startX;
    touch.deltaY = first.clientY - touch.startY;
    if (scale > 1) {
      event.preventDefault();
      onPanChange(
        clampPan(
          { x: touch.startPan.x + touch.deltaX, y: touch.startPan.y + touch.deltaY },
          scale,
          bounds(),
        ),
      );
    }
  };

  const handleTouchEnd = (event: React.TouchEvent<HTMLDivElement>) => {
    if (event.touches.length < 2) pinchRef.current = null;
    const touch = touchRef.current;
    if (touch && scale <= 1) {
      const direction = swipeDirection(touch.deltaX, touch.deltaY);
      if (direction !== 0) onSwipe(direction);
    }
    if (event.touches.length === 0) touchRef.current = null;
  };

  return (
    <div
      ref={stageRef}
      data-testid="media-viewer-stage"
      className="relative flex h-full w-full touch-none select-none items-center justify-center overflow-hidden"
      onWheel={handleWheel}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onPointerLeave={endDrag}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
    >
      <img
        src={src}
        alt=""
        data-testid="media-viewer-image"
        draggable={false}
        className="max-h-full max-w-full select-none object-contain will-change-transform [transform:translate(var(--viewer-x),var(--viewer-y))_scale(var(--viewer-scale))]"
        style={{
          "--viewer-x": `${pan.x}px`,
          "--viewer-y": `${pan.y}px`,
          "--viewer-scale": String(scale),
        }}
      />
    </div>
  );
}
