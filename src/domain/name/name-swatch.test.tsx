// @vitest-environment jsdom
import { act } from "react";

import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { NameSwatch } from "./name-swatch.js";
import { ProfileNamePreview } from "./profile-name-preview.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("NameSwatch", () => {
  it("paints the palette color through a custom property", () => {
    const html = renderToStaticMarkup(
      <NameSwatch color="#22c55e" label="Usar #22c55e" pressed={false} onSelect={() => {}} />,
    );
    expect(html).toContain('style="--profile-name-swatch:#22c55e"');
    expect(html).toContain('aria-pressed="false"');
    expect(html).toContain('aria-label="Usar #22c55e"');
  });

  it("marks the chosen color and hands the click back", () => {
    const onSelect = vi.fn();
    const host = document.createElement("div");
    const root = createRoot(host);
    act(() =>
      root.render(<NameSwatch color="#8b5cf6" label="Usar #8b5cf6" pressed onSelect={onSelect} />),
    );
    const button = host.querySelector("button")!;
    expect(button.getAttribute("aria-pressed")).toBe("true");
    act(() => button.click());
    expect(onSelect).toHaveBeenCalledWith("#8b5cf6");
    act(() => root.unmount());
  });
});

describe("ProfileNamePreview", () => {
  it("the theme button draws with the theme's own font and gradient", () => {
    const html = renderToStaticMarkup(
      <ProfileNamePreview theme="NEON" sample>
        Neon
      </ProfileNamePreview>,
    );
    expect(html).toContain("profile-name-theme-neon");
    expect(html).toContain("profile-name-sample--sample");
    expect(html).toContain("Impact");
    expect(html).toContain("linear-gradient(90deg, #ff4fa3, #8b5cf6, #0ea5e9)");
    expect(html).toContain("background-clip:text");
  });

  it("a single-color theme takes the chosen color", () => {
    const html = renderToStaticMarkup(
      <ProfileNamePreview theme="DEFAULT" font="MONO" color="#22c55e">
        Mel
      </ProfileNamePreview>,
    );
    expect(html).toContain("color:#22c55e");
    expect(html).toContain("Courier New");
    expect(html).not.toContain("background-clip");
  });

  it("a gradient theme keeps the chosen color as the first stop", () => {
    const html = renderToStaticMarkup(
      <ProfileNamePreview theme="NEON" color="#22c55e">
        Mel
      </ProfileNamePreview>,
    );
    expect(html).toContain("linear-gradient(90deg, #22c55e, #8b5cf6, #0ea5e9)");
    expect(html).toContain("background-clip:text");
  });

  it("without anything chosen the theme paints itself", () => {
    const html = renderToStaticMarkup(<ProfileNamePreview theme="DEFAULT">Mel</ProfileNamePreview>);
    expect(html).toContain("color:#ff7a18");
  });
});
