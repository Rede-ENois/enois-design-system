import { describe, expect, it } from "vitest";

import { THEME_COLLECTIONS, palette } from "./theme-collections.js";

const spec = (radius?: string) =>
  palette({
    background: "#101418",
    surface: "#1a2028",
    muted: "#222a33",
    border: "#2a323c",
    primary: "#3b82f6",
    onPrimary: "#ffffff",
    text: { strong: "#ffffff", subtle: "#9ca3af", date: "#9ca3af" },
    ...(radius ? { radius } : {}),
  }) as Record<string, string>;

describe("palette radius tokens", () => {
  it("derives the radii in pixels from a rem base, so cards stay rounded rectangles", () => {
    const tokens = spec();

    expect(tokens["--radius"]).toBe("0.875rem");
    expect(tokens["--radius-sm"]).toBe("10px");
    expect(tokens["--radius-xl"]).toBe("18px");
    expect(tokens["--radius-2xl"]).toBe("22px");
    expect(tokens["--radius-3xl"]).toBe("26px");
  });

  it("keeps a square theme square", () => {
    const tokens = spec("0px");

    expect(tokens["--radius-sm"]).toBe("0px");
    expect(tokens["--radius-3xl"]).toBe("0px");
  });
});

describe("aero-glass no celular (#519)", () => {
  it("só aplica o backdrop-filter em tela larga, para o celular não ficar com o véu cinza", () => {
    const aero = THEME_COLLECTIONS.find((collection) => collection.id === "aero-glass")!;
    const css = String(aero.css);

    expect(css).toContain("@supports (backdrop-filter: blur(1px)) and (min-width: 768px)");
    // Fora do bloco de tela larga, nenhuma regra de backdrop-filter sobra ativa.
    const semTelaLarga = css
      .replace(
        /@supports \(backdrop-filter: blur\(1px\)\) and \(min-width: 768px\) \{[\s\S]*?\n\}/,
        "",
      )
      .replace(/@media \(prefers-reduced-transparency: reduce\) \{[\s\S]*?\n\}/, "");
    expect(semTelaLarga).not.toContain("backdrop-filter: blur(10px)");
  });
});
