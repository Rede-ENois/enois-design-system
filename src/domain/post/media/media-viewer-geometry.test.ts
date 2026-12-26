import { describe, expect, it } from "vitest";

import {
  MEDIA_VIEWER_MAX_ZOOM,
  MEDIA_VIEWER_MIN_ZOOM,
  clampItemIndex,
  clampPan,
  clampZoom,
  nextItemIndex,
  pinchZoom,
  stepZoom,
  swipeDirection,
  touchDistance,
  zoomPercent,
} from "./media-viewer-geometry.js";

describe("media viewer geometry", () => {
  it("clamps zoom between the configured limits", () => {
    expect(clampZoom(0.2)).toBe(MEDIA_VIEWER_MIN_ZOOM);
    expect(clampZoom(99)).toBe(MEDIA_VIEWER_MAX_ZOOM);
    expect(clampZoom(Number.NaN)).toBe(MEDIA_VIEWER_MIN_ZOOM);
    expect(stepZoom(1, 0.5)).toBe(1.5);
    expect(stepZoom(3.8, 0.5)).toBe(4);
    expect(stepZoom(1.2, -0.5)).toBe(1);
    expect(zoomPercent(1.5)).toBe(150);
  });

  it("keeps the dragged image inside the visible area and centered at scale 1", () => {
    const bounds = { width: 400, height: 300 };
    expect(clampPan({ x: 120, y: -50 }, 1, bounds)).toEqual({ x: 0, y: 0 });
    expect(clampPan({ x: 999, y: -999 }, 2, bounds)).toEqual({ x: 200, y: -150 });
    expect(clampPan({ x: -999, y: 999 }, 2, bounds)).toEqual({ x: -200, y: 150 });
    expect(clampPan({ x: 40, y: 20 }, 2, bounds)).toEqual({ x: 40, y: 20 });
  });

  it("computes pinch zoom and touch distance", () => {
    expect(touchDistance({ clientX: 0, clientY: 0 }, { clientX: 3, clientY: 4 })).toBe(5);
    expect(pinchZoom(1, 100, 200)).toBe(2);
    expect(pinchZoom(2, 100, 1000)).toBe(4);
    expect(pinchZoom(2, 0, 100)).toBe(2);
  });

  it("recognizes horizontal swipes and ignores small or vertical drags", () => {
    expect(swipeDirection(-120, 10)).toBe(1);
    expect(swipeDirection(120, -10)).toBe(-1);
    expect(swipeDirection(20, 0)).toBe(0);
    expect(swipeDirection(-80, 90)).toBe(0);
  });

  it("navigates carousel indexes with wrap-around", () => {
    expect(clampItemIndex(-3, 4)).toBe(0);
    expect(clampItemIndex(9, 4)).toBe(3);
    expect(clampItemIndex(2, 0)).toBe(0);
    expect(nextItemIndex(0, -1, 4)).toBe(3);
    expect(nextItemIndex(3, 1, 4)).toBe(0);
    expect(nextItemIndex(1, 2, 4)).toBe(3);
    expect(nextItemIndex(0, 1, 1)).toBe(0);
  });
});
