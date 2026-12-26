import { describe, expect, it } from "vitest";

import {
  DEFAULT_EDITOR_STATE,
  clampCrop,
  commitHistory,
  createHistory,
  cropRectForAspect,
  currentZoom,
  filterString,
  moveCrop,
  orientedSize,
  outputDimensions,
  redoHistory,
  resizeCropRect,
  rotateState,
  sourcePrefersPng,
  undoHistory,
} from "./editor-state.js";

describe("image editor state geometry", () => {
  it("fits predefined aspects inside the oriented image", () => {
    const square = cropRectForAspect(1, 1600, 900);
    expect(square.height).toBeCloseTo(1);
    expect(square.width * 1600).toBeCloseTo(square.height * 900);
    expect(square.x).toBeCloseTo((1 - square.width) / 2);

    const wide = cropRectForAspect(16 / 9, 900, 1600);
    expect(wide.width).toBeCloseTo(1);
    expect((wide.width * 900) / (wide.height * 1600)).toBeCloseTo(16 / 9);
  });

  it("zooms around the current center keeping the aspect", () => {
    const zoomed = cropRectForAspect(1, 1000, 1000, 2, { x: 0.3, y: 0.7 });
    expect(zoomed.width).toBeCloseTo(0.5);
    expect(zoomed.height).toBeCloseTo(0.5);
    expect(zoomed.x).toBeCloseTo(0.05);
    expect(zoomed.y).toBeCloseTo(0.45);
    expect(currentZoom(zoomed, "1:1", 4, 3, 1000, 1000)).toBeCloseTo(2);
  });

  it("returns a free centered crop when there is no aspect", () => {
    expect(cropRectForAspect(null, 500, 500, 1)).toEqual({
      x: 0,
      y: 0,
      width: 1,
      height: 1,
    });
  });

  it("keeps the crop inside the image when moving and clamping", () => {
    const moved = moveCrop({ x: 0.2, y: 0.2, width: 0.5, height: 0.5 }, 0.6, -0.9);
    expect(moved.x).toBeCloseTo(0.5);
    expect(moved.y).toBeCloseTo(0);
    expect(clampCrop({ x: -1, y: 2, width: 2, height: 0.001 })).toEqual({
      x: 0,
      y: 0.96,
      width: 1,
      height: 0.04,
    });
  });

  it("resizes from a corner with a fixed aspect and keeps the opposite anchor", () => {
    const start = { x: 0.25, y: 0.25, width: 0.5, height: 0.5 };
    const resized = resizeCropRect(start, "se", { x: 0.25, y: 0.25 }, 1, 1000, 1000);
    // Arrastar até o canto superior esquerdo inverte o sentido e é limitado pelo mínimo.
    expect(resized.width).toBeGreaterThanOrEqual(0.04);
    expect(resized.height).toBeGreaterThanOrEqual(0.04);

    const expanded = resizeCropRect(start, "se", { x: 0.9, y: 0.9 }, 1, 1000, 1000);
    expect(expanded.x).toBeCloseTo(0.25);
    expect(expanded.y).toBeCloseTo(0.25);
    expect(expanded.width).toBeCloseTo(expanded.height);
    expect(expanded.width).toBeCloseTo(0.65);
  });

  it("keeps pixel aspect ratio for non-square images when resizing", () => {
    const start = { x: 0, y: 0, width: 0.5, height: 0.5 };
    const resized = resizeCropRect(start, "se", { x: 0.8, y: 0.6 }, 2, 2000, 1000);
    const pixelAspect = (resized.width * 2000) / Math.max(1, resized.height * 1000);
    expect(pixelAspect).toBeCloseTo(2, 1);
  });

  it("swaps the crop when rotating a quarter turn and computes oriented size", () => {
    const state = {
      ...DEFAULT_EDITOR_STATE,
      crop: { x: 0.1, y: 0.2, width: 0.4, height: 0.3 },
    };
    const rotated = rotateState(state, "right");
    expect(rotated.rotation).toBe(90);
    expect(rotated.crop.x).toBeCloseTo(0.5);
    expect(rotated.crop.y).toBeCloseTo(0.1);
    expect(rotated.crop.width).toBeCloseTo(0.3);
    expect(rotated.crop.height).toBeCloseTo(0.4);
    expect(rotateState(rotated, "left").rotation).toBe(0);
    expect(orientedSize({ width: 800, height: 600 }, 90)).toEqual({
      width: 600,
      height: 800,
    });
    expect(orientedSize({ width: 800, height: 600 }, 180)).toEqual({
      width: 800,
      height: 600,
    });
  });

  it("builds the CSS filter from the adjustments", () => {
    expect(filterString({ brightness: 20, contrast: -30, saturation: 40, exposure: 10 })).toBe(
      "brightness(130%) contrast(70%) saturate(140%)",
    );
  });

  it("caps output dimensions to the requested max side without upscaling", () => {
    const crop = { x: 0, y: 0, width: 1, height: 1 };
    expect(outputDimensions(4000, 2000, crop, "1080")).toEqual({
      width: 1080,
      height: 540,
    });
    expect(outputDimensions(800, 600, crop, "2048")).toEqual({ width: 800, height: 600 });
    expect(outputDimensions(4000, 2000, { ...crop, width: 0.5, height: 0.5 }, "720")).toEqual({
      width: 720,
      height: 360,
    });
    expect(outputDimensions(100, 50, crop, "original")).toEqual({ width: 100, height: 50 });
  });

  it("knows which sources need PNG to preserve alpha", () => {
    expect(sourcePrefersPng("image/png")).toBe(true);
    expect(sourcePrefersPng("image/webp")).toBe(true);
    expect(sourcePrefersPng("image/jpeg")).toBe(false);
    expect(sourcePrefersPng(undefined)).toBe(false);
  });
});

describe("image editor history", () => {
  it("undoes, redoes and clears the future on a new commit", () => {
    const first = { ...DEFAULT_EDITOR_STATE, rotation: 90 as const };
    const second = { ...first, flipHorizontal: true };
    let history = createHistory();
    history = commitHistory(history, first);
    history = commitHistory(history, second);
    expect(history.past).toHaveLength(2);
    history = undoHistory(history);
    expect(history.present.rotation).toBe(90);
    expect(history.future).toHaveLength(1);
    history = undoHistory(history);
    expect(history.present).toEqual(DEFAULT_EDITOR_STATE);
    history = redoHistory(history);
    expect(history.present.rotation).toBe(90);
    const branch = commitHistory(history, { ...DEFAULT_EDITOR_STATE, flipVertical: true });
    expect(branch.future).toHaveLength(0);
    expect(branch.present.flipVertical).toBe(true);
  });

  it("ignores undo/redo at the edges", () => {
    const empty = createHistory();
    expect(undoHistory(empty)).toBe(empty);
    expect(redoHistory(empty)).toBe(empty);
  });
});
