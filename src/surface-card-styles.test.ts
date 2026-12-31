// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync(new URL("./styles.css", import.meta.url), "utf8");

describe("surface-card utility", () => {
  it("reads the scoped surface token so profile themes and themed cards repaint it", () => {
    const rule = css.match(/@utility surface-card\s*\{([^}]*)\}/)?.[1] ?? "";
    expect(rule).toContain("background-color: var(--surface-card)");
    expect(rule).not.toContain("var(--color-surface-card)");
  });
});
