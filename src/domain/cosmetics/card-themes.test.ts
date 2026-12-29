import { describe, expect, it } from "vitest";

import { contrastRatio, hexToRgb, oklchToRgb } from "../../lib/theme/color.js";
import type { RgbColor } from "../../types/lib/theme/rgb-color.js";

import { CARD_THEMES } from "./card-themes.js";

const AA_TEXT = 4.5;

function mix(first: RgbColor, second: RgbColor, amount: number): RgbColor {
  return {
    r: first.r * amount + second.r * (1 - amount),
    g: first.g * amount + second.g * (1 - amount),
    b: first.b * amount + second.b * (1 - amount),
  };
}

function hex(value: string): RgbColor {
  const short = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(value);
  return hexToRgb(
    short ? `#${short[1]}${short[1]}${short[2]}${short[2]}${short[3]}${short[3]}` : value,
  );
}

function rgb(color: string): RgbColor {
  const oklch = /^oklch\(([\d.]+) ([\d.]+) ([\d.]+)\)$/.exec(color);
  if (oklch) return oklchToRgb(Number(oklch[1]), Number(oklch[2]), Number(oklch[3]));
  const colorMix = /^color-mix\(in srgb, (#[0-9a-f]{3,6}) (\d+)%, (#[0-9a-f]{3,6})\)$/.exec(color);
  if (colorMix) return mix(hex(colorMix[1]), hex(colorMix[3]), Number(colorMix[2]) / 100);
  return hex(color);
}

function contrast(a: string, b: string): number {
  return contrastRatio(rgb(a), rgb(b));
}

function surfaceOver(surface: string, background: string): RgbColor {
  const match = /^rgba?\(([^)]+)\)$/.exec(surface);
  if (!match) return hexToRgb(background);
  const [r, g, b, alpha] = match[1].split(/[,\s/]+/).map(Number);
  return mix({ r: r / 255, g: g / 255, b: b / 255 }, hexToRgb(background), alpha ?? 1);
}

describe("card themes", () => {
  it.each(Object.entries(CARD_THEMES))(
    "%s: text and app primary text read on both stops",
    (_, theme) => {
      for (const stop of [theme.top, theme.bottom]) {
        expect(contrast(theme.fg, stop)).toBeGreaterThanOrEqual(AA_TEXT);
        expect(contrast(theme.tokens["--primary-text"], stop)).toBeGreaterThanOrEqual(AA_TEXT);
      }
      const surface = surfaceOver(theme.surface, theme.bottom);
      expect(
        contrastRatio(rgb(theme.fg), surface),
        `${theme.fg} sobre surface`,
      ).toBeGreaterThanOrEqual(AA_TEXT);
    },
  );

  it.each(Object.entries(CARD_THEMES))("%s: button label reads on the card accent", (_, theme) => {
    expect(contrast(theme.tokens["--primary-foreground"], theme.accent)).toBeGreaterThanOrEqual(
      AA_TEXT,
    );
  });

  it.each(Object.entries(CARD_THEMES))(
    "%s: tone semantic text passes AA on the card stops and surface",
    (_, theme) => {
      const backgrounds = [theme.top, theme.bottom];
      for (const token of ["--destructive", "--growth", "--signal-love"]) {
        for (const stop of backgrounds) {
          expect(contrast(theme.tokens[token], stop), `${token} em ${stop}`).toBeGreaterThanOrEqual(
            AA_TEXT,
          );
        }
        expect(
          contrastRatio(rgb(theme.tokens[token]), surfaceOver(theme.surface, theme.bottom)),
          `${token} sobre surface`,
        ).toBeGreaterThanOrEqual(AA_TEXT);
      }
      for (const token of ["--destructive", "--growth"]) {
        const foreground =
          token === "--destructive" ? "--destructive-foreground" : "--growth-foreground";
        expect(
          contrast(theme.tokens[foreground], theme.tokens[token]),
          `${foreground} sobre ${token}`,
        ).toBeGreaterThanOrEqual(AA_TEXT);
      }
      const opportunityTint = mix(rgb(theme.tokens["--opportunity"]), hexToRgb(theme.bottom), 0.15);
      expect(
        contrastRatio(rgb(theme.tokens["--opportunity-foreground"]), opportunityTint),
        "--opportunity-foreground sobre oportunidade",
      ).toBeGreaterThanOrEqual(AA_TEXT);
    },
  );

  it("every card theme carries tone tokens for the components inside the card", () => {
    for (const [id, theme] of Object.entries(CARD_THEMES)) {
      for (const token of [
        "--primary",
        "--primary-foreground",
        "--primary-text",
        "--destructive",
        "--destructive-foreground",
        "--growth",
        "--growth-foreground",
        "--signal-love",
        "--opportunity",
        "--opportunity-foreground",
      ]) {
        expect(theme.tokens[token], `${id} sem ${token}`).toBeTruthy();
      }
    }
  });
});
