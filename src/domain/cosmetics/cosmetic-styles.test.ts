// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync(new URL("../../styles.css", import.meta.url), "utf8");

function rule(selector: string): string {
  const start = css.indexOf(`${selector} {`);
  return start < 0 ? "" : css.slice(start, css.indexOf("}", start));
}

describe("cosmetics styles", () => {
  it("keeps the absolute banner art inside its album slot", () => {
    expect(rule(".cos-art-banner")).toContain("position: absolute");
    expect(rule(".cos-album__slots li")).toContain("position: relative");
  });

  it("repaints the page tokens on a themed card so app slots stay readable", () => {
    const themed = rule(".cos-card--themed");
    for (const token of [
      "--background",
      "--foreground",
      "--card",
      "--card-foreground",
      "--popover",
      "--popover-foreground",
      "--on-foreground",
      "--primary-soft",
      "--secondary",
      "--secondary-foreground",
      "--accent",
      "--accent-foreground",
      "--muted",
      "--muted-foreground",
      "--surface-card",
      "--surface-1",
      "--surface-2",
      "--surface-3",
      "--border",
      "--input",
      "--border-soft",
      "--border-strong",
      "--ring",
      "--text-strong",
      "--text-subtle",
      "--text-date",
      "--placeholder-color",
    ]) {
      expect(themed).toContain(`${token}:`);
    }
    // The primary depends on the theme tone, so it comes inline from cardThemeStyle.
    expect(themed).not.toContain("--primary:");
  });

  it("keeps each look card at its own height when another one opens its pieces", () => {
    expect(rule(".cos-shop__look-grid")).toContain("align-items: start");
  });

  // Bug #1105: a coluna abaixo de 150px fazia o card transbordar e o pé (com o botão) sumia.
  it("deixa a coluna da grade de looks caber abaixo de 150px", () => {
    const grid = rule(".cos-shop__look-grid");
    expect(grid).toContain("repeat(auto-fill, minmax(min(150px, 100%), 1fr))");
    expect(grid).toContain("container-type: inline-size");
  });

  it("faz a coluna lateral ceder largura antes do catálogo de looks", () => {
    const main = rule(".cos-shop__main");
    expect(main).toContain("min(370px, 30%)");
    expect(main).not.toContain("370px;");
  });
});
