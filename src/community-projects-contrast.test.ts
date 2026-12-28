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

const MODES = [
  ["light", 0],
  ["dark", 1],
] as const;

describe("community projects views contrast (WCAG AA)", () => {
  const card = token("surface-card");
  const textStrong = token("text-strong");
  const textSubtle = token("text-subtle");
  const primary = token("primary");
  const primaryText = token("primary-text");
  const primarySoft = token("primary-soft");
  const destructive = token("destructive");
  const destructiveForeground = token("destructive-foreground");

  for (const [mode, index] of MODES) {
    it(`${mode}: title, summary, author and links read on the card`, () => {
      const ground = color(card[index]);
      for (const [name, pair] of Object.entries({
        "text-strong": textStrong,
        "text-subtle": textSubtle,
        primary,
      })) {
        expect(contrastRatio(color(pair[index]), ground), name).toBeGreaterThanOrEqual(4.5);
      }
    });

    it(`${mode}: category chip reads on primary-soft`, () => {
      expect(
        contrastRatio(color(primaryText[index]), color(primarySoft[index])),
      ).toBeGreaterThanOrEqual(4.5);
    });

    it(`${mode}: destructive owner action and its solid control read`, () => {
      expect(contrastRatio(color(destructive[index]), color(card[index]))).toBeGreaterThanOrEqual(
        4.5,
      );
      expect(
        contrastRatio(color(destructiveForeground[index]), color(destructive[index])),
      ).toBeGreaterThanOrEqual(4.5);
    });
  }
});
