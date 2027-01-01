// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { contrastRatio, hexToRgb, oklchToRgb } from "./lib/theme/color.js";
import type { RgbColor } from "./types/lib/theme/rgb-color.js";

const css = readFileSync(new URL("./styles.css", import.meta.url), "utf8");

function token(name: string): [string, string] {
  const pattern = new RegExp(`--${name}:\\s*(#[0-9a-f]{6}|oklch\\([^)]*\\))`, "gi");
  const values = [...css.matchAll(pattern)].map((match) => match[1]);
  expect(values.length, name).toBeGreaterThanOrEqual(2);
  return [values[0], values[1]];
}

function color(value: string): RgbColor {
  if (value.startsWith("#")) return hexToRgb(value);
  const [lightness, chroma, hue] = value.slice("oklch(".length, -1).trim().split(/\s+/).map(Number);
  return oklchToRgb(lightness, chroma, hue);
}

function ratio(foreground: [string, string], background: [string, string], index: number): number {
  return contrastRatio(color(foreground[index]), color(background[index]));
}

const MODES = [
  ["light", 0],
  ["dark", 1],
] as const;

describe("native call views contrast (WCAG AA)", () => {
  const background = token("background");
  const surface = token("surface-2");
  const strong = token("text-strong");
  const subtle = token("text-subtle");
  const destructive = token("destructive");
  const destructiveForeground = token("destructive-foreground");
  const primary = token("primary");
  const primaryForeground = token("primary-foreground");

  for (const [mode, index] of MODES) {
    it(`${mode}: text reads on room, tile and dialog surfaces`, () => {
      for (const [name, ground] of [
        ["background", background],
        ["surface-2", surface],
      ] as const) {
        expect(ratio(strong, ground, index), `strong on ${name}`).toBeGreaterThanOrEqual(4.5);
        expect(ratio(subtle, ground, index), `subtle on ${name}`).toBeGreaterThanOrEqual(4.5);
      }
    });

    it(`${mode}: button and error tones keep AA text contrast`, () => {
      expect(ratio(destructiveForeground, destructive, index)).toBeGreaterThanOrEqual(4.5);
      expect(ratio(primaryForeground, primary, index)).toBeGreaterThanOrEqual(4.5);
      expect(ratio(destructive, background, index)).toBeGreaterThanOrEqual(4.5);
    });
  }
});
