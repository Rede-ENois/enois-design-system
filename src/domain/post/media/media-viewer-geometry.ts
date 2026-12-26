export const MEDIA_VIEWER_MIN_ZOOM = 1;
export const MEDIA_VIEWER_MAX_ZOOM = 4;
export const MEDIA_VIEWER_ZOOM_STEP = 0.5;
const SWIPE_THRESHOLD = 48;

export function clampZoom(value: number): number {
  if (!Number.isFinite(value)) return MEDIA_VIEWER_MIN_ZOOM;
  const clamped = Math.min(MEDIA_VIEWER_MAX_ZOOM, Math.max(MEDIA_VIEWER_MIN_ZOOM, value));
  return Math.round(clamped * 100) / 100;
}

export function stepZoom(current: number, delta: number): number {
  return clampZoom(current + delta);
}

export function zoomPercent(scale: number): number {
  return Math.round(clampZoom(scale) * 100);
}

/** Mantém a imagem ampliada dentro da área visível (nunca some nas bordas). */
export function clampPan(
  pan: { x: number; y: number },
  scale: number,
  bounds: { width: number; height: number },
): { x: number; y: number } {
  if (scale <= 1) return { x: 0, y: 0 };
  const maxX = Math.max(0, (bounds.width * (scale - 1)) / 2);
  const maxY = Math.max(0, (bounds.height * (scale - 1)) / 2);
  return {
    x: Math.min(maxX, Math.max(-maxX, pan.x)),
    y: Math.min(maxY, Math.max(-maxY, pan.y)),
  };
}

export function pinchZoom(startScale: number, startDistance: number, distance: number): number {
  if (startDistance <= 0 || !Number.isFinite(distance)) return clampZoom(startScale);
  return clampZoom(startScale * (distance / startDistance));
}

export function touchDistance(
  first: { clientX: number; clientY: number },
  second: { clientX: number; clientY: number },
): number {
  return Math.hypot(second.clientX - first.clientX, second.clientY - first.clientY);
}

/** Swipe para a esquerda avança (+1), para a direita volta (-1). */
export function swipeDirection(deltaX: number, deltaY: number): -1 | 0 | 1 {
  if (Math.abs(deltaX) < SWIPE_THRESHOLD || Math.abs(deltaX) <= Math.abs(deltaY)) return 0;
  return deltaX < 0 ? 1 : -1;
}

export function clampItemIndex(index: number, total: number): number {
  if (total <= 0) return 0;
  if (!Number.isFinite(index)) return 0;
  return Math.min(total - 1, Math.max(0, Math.trunc(index)));
}

export function nextItemIndex(index: number, delta: number, total: number): number {
  if (total <= 0) return 0;
  return (((index + delta) % total) + total) % total;
}
