import { describe, expect, it } from "vitest";

import { removeBackgroundPixels } from "./remove-background.js";

function pixels(rows: number[][]): Uint8ClampedArray {
  const data = new Uint8ClampedArray(rows.length * 4);
  rows.forEach((pixel, index) => data.set(pixel, index * 4));
  return data;
}

describe("removeBackgroundPixels", () => {
  it("removes the uniform border and keeps the opaque subject", () => {
    const red = [220, 20, 20, 255];
    const blue = [20, 40, 220, 255];
    // 4x4: borda vermelha, miolo 2x2 azul.
    const source = pixels([
      red,
      red,
      red,
      red,
      red,
      blue,
      blue,
      red,
      red,
      blue,
      blue,
      red,
      red,
      red,
      red,
      red,
    ]);
    const result = removeBackgroundPixels(source, 4, 4, 20);
    expect(result.changed).toBeGreaterThan(0);
    // Borda ficou transparente.
    expect(result.data[3]).toBe(0);
    expect(result.data[(3 * 4 + 3) * 4 + 3]).toBe(0);
    // Miolo preservado.
    expect(result.data[(1 * 4 + 1) * 4 + 3]).toBe(255);
    expect(result.data[(2 * 4 + 2) * 4 + 3]).toBe(255);
    expect(Array.from(result.data.slice((1 * 4 + 1) * 4, (1 * 4 + 1) * 4 + 3))).toEqual([
      20, 40, 220,
    ]);
    // Não muta a fonte original.
    expect(source[3]).toBe(255);
  });

  it("preserves transparency inside the subject and needs a coherent tolerance", () => {
    const bg = [240, 240, 240, 255];
    const subject = [10, 10, 10, 128];
    const source = pixels([bg, bg, bg, bg, subject, bg, bg, bg, bg]);
    const tight = removeBackgroundPixels(source, 3, 3, 5);
    expect(tight.data[3]).toBe(0);
    expect(tight.data[4 * 4 + 3]).toBe(128);
    const zero = removeBackgroundPixels(source, 3, 3, 0);
    expect(zero.changed).toBe(8);
    expect(zero.data[3]).toBe(0);
    expect(zero.data[4 * 4 + 3]).toBe(128);
  });

  it("handles empty dimensions without throwing", () => {
    expect(removeBackgroundPixels(new Uint8ClampedArray(0), 0, 0, 20)).toEqual({
      data: new Uint8ClampedArray(0),
      changed: 0,
    });
  });

  it("allows smooth gradients to be removed when connected to the border", () => {
    const rows: number[][] = [];
    for (let y = 0; y < 6; y++) {
      for (let x = 0; x < 6; x++) {
        const v = 200 + x * 4;
        if (x >= 2 && x <= 3 && y >= 2 && y <= 3) rows.push([10, 120, 30, 255]);
        else rows.push([v, v, v, 255]);
      }
    }
    const result = removeBackgroundPixels(pixels(rows), 6, 6, 10);
    expect(result.data[(2 * 6 + 2) * 4 + 3]).toBe(255);
    expect(result.data[3]).toBe(0);
  });
});
