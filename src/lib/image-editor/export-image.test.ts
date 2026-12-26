// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DEFAULT_EDITOR_STATE } from "./editor-state.js";
import { exportEditedImage, renderEditedCanvas } from "./export-image.js";

function fakeCanvasDocument() {
  const events: unknown[][] = [];
  const context = {
    filter: "none",
    strokeStyle: "",
    fillStyle: "",
    lineWidth: 0,
    lineCap: "",
    lineJoin: "",
    font: "",
    textBaseline: "",
    save: () => events.push(["save"]),
    restore: () => events.push(["restore"]),
    translate: (...args: number[]) => events.push(["translate", ...args]),
    rotate: (...args: number[]) => events.push(["rotate", ...args]),
    scale: (...args: number[]) => events.push(["scale", ...args]),
    drawImage: (...args: unknown[]) => {
      events.push(["drawImage", args.length, context.filter]);
    },
    strokeRect: (...args: number[]) => events.push(["strokeRect", ...args]),
    beginPath: () => events.push(["beginPath"]),
    moveTo: (...args: number[]) => events.push(["moveTo", ...args]),
    lineTo: (...args: number[]) => events.push(["lineTo", ...args]),
    stroke: () => events.push(["stroke", context.lineWidth, context.strokeStyle]),
    ellipse: (...args: number[]) => events.push(["ellipse", ...args]),
    fillText: (...args: unknown[]) => events.push(["fillText", ...args, context.fillStyle]),
    getImageData: (_x: number, _y: number, w: number, h: number) => ({
      data: new Uint8ClampedArray(w * h * 4).fill(255),
    }),
    putImageData: () => events.push(["putImageData"]),
  };
  const canvases: { width: number; height: number }[] = [];
  const doc = {
    createElement: (tag: string) => {
      if (tag !== "canvas") return {};
      const canvas = {
        width: 0,
        height: 0,
        getContext: () => context,
        toBlob: (callback: (blob: Blob | null) => void, type?: string) =>
          callback(new Blob(["x"], { type: type ?? "image/png" })),
        toDataURL: () => "data:image/png;base64,AAA",
      };
      canvases.push(canvas);
      return canvas;
    },
  } as unknown as Document;
  return { doc, events, context, canvases };
}

class FakeImage {
  naturalWidth = 100;
  naturalHeight = 50;
  width = 100;
  height = 50;
  crossOrigin = "";
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  set src(_value: string) {
    queueMicrotask(() => this.onload?.());
  }
}

describe("renderEditedCanvas", () => {
  it("applies crop, orientation, flips, adjustments and output resize", () => {
    const { doc, events, canvases } = fakeCanvasDocument();
    const state = {
      ...DEFAULT_EDITOR_STATE,
      rotation: 90 as const,
      flipHorizontal: true,
      aspect: "1:1" as const,
      crop: { x: 0.1, y: 0.2, width: 0.5, height: 0.4 },
      adjustments: { brightness: 10, contrast: 20, saturation: -10, exposure: 5 },
      outputSize: "512" as const,
    };
    const output = renderEditedCanvas({} as CanvasImageSource, 400, 200, state, doc);
    // Rotacionado: 200 x 400 de base; recorte 0.5 x 0.4 => 100 x 160; cabe em 512 sem upscale.
    expect(output.width).toBe(100);
    expect(output.height).toBe(160);
    expect(canvases[0]).toMatchObject({ width: 200, height: 400 });
    expect(events).toContainEqual(["rotate", Math.PI / 2]);
    expect(events).toContainEqual(["scale", -1, 1]);
    expect(events).toContainEqual([
      "drawImage",
      9,
      "brightness(115%) contrast(120%) saturate(90%)",
    ]);
  });

  it("draws annotations over the final pixels", () => {
    const { doc, events } = fakeCanvasDocument();
    const state = {
      ...DEFAULT_EDITOR_STATE,
      annotations: [
        {
          id: "a",
          tool: "rectangle" as const,
          color: "rgb(255,0,0)",
          strokeWidth: 0.02,
          points: [
            { x: 0.1, y: 0.1 },
            { x: 0.5, y: 0.4 },
          ],
        },
        {
          id: "b",
          tool: "arrow" as const,
          color: "rgb(255,0,0)",
          strokeWidth: 0.02,
          points: [
            { x: 0.1, y: 0.1 },
            { x: 0.8, y: 0.8 },
          ],
        },
        {
          id: "c",
          tool: "ellipse" as const,
          color: "rgb(0,255,0)",
          strokeWidth: 0.02,
          points: [
            { x: 0.2, y: 0.2 },
            { x: 0.6, y: 0.6 },
          ],
        },
        {
          id: "d",
          tool: "text" as const,
          color: "rgb(0,0,255)",
          strokeWidth: 0.02,
          points: [{ x: 0.2, y: 0.2 }],
          text: "Oi",
        },
      ],
    };
    const output = renderEditedCanvas({} as CanvasImageSource, 100, 50, state, doc);
    expect(output.width).toBe(100);
    expect(events.some((event) => event[0] === "strokeRect")).toBe(true);
    expect(events.some((event) => event[0] === "ellipse")).toBe(true);
    expect(events.some((event) => event[0] === "fillText" && event[1] === "Oi")).toBe(true);
    expect(events.filter((event) => event[0] === "stroke").length).toBeGreaterThanOrEqual(3);
  });

  it("preserves transparency as PNG when the background was removed", async () => {
    vi.stubGlobal("Image", FakeImage);
    const { doc } = fakeCanvasDocument();
    const blob = await exportEditedImage(
      "blob:original",
      { ...DEFAULT_EDITOR_STATE, backgroundRemoved: true },
      { sourceMimeType: "image/jpeg", doc },
    );
    expect(blob.type).toBe("image/png");
    vi.unstubAllGlobals();
  });

  it("uses JPEG for opaque photos and PNG for transparent sources", async () => {
    vi.stubGlobal("Image", FakeImage);
    const { doc } = fakeCanvasDocument();
    const jpeg = await exportEditedImage("blob:original", DEFAULT_EDITOR_STATE, {
      sourceMimeType: "image/jpeg",
      doc,
    });
    expect(jpeg.type).toBe("image/jpeg");
    const png = await exportEditedImage("blob:original", DEFAULT_EDITOR_STATE, {
      sourceMimeType: "image/png",
      doc,
    });
    expect(png.type).toBe("image/png");
    vi.unstubAllGlobals();
  });
});
