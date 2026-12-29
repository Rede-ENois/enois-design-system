// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync(new URL("../../../styles.css", import.meta.url), "utf8").replace(
  /\/\*[\s\S]*?\*\//g,
  "",
);

function rule(selector: string): string {
  const found = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].find(([, selectors]) =>
    selectors.split(",").some((part) => part.trim() === selector),
  );
  return found?.[2] ?? "";
}

describe("media viewer fullscreen styles", () => {
  it.each([
    '[data-media-viewer="true"]:fullscreen',
    '[data-media-viewer="true"][data-fullscreen="true"]',
  ])("zera o translate de centralização em %s", (selector) => {
    const block = rule(selector);
    expect(block).toContain("inset: 0");
    expect(block).toContain("left: 0");
    expect(block).toContain("top: 0");
    expect(block).toContain("transform: none");
    expect(block).toContain("width: 100vw");
    expect(block).toContain("height: 100dvh");
  });
});
