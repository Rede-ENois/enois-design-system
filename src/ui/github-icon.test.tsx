// @vitest-environment jsdom
import { createElement } from "react";

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { GITHUB_ICON_PATH, GithubIcon } from "./github-icon.js";

describe("GithubIcon", () => {
  it("desenha o path inteiro da marca, sem numero colado que o parser SVG corta", () => {
    const html = renderToStaticMarkup(createElement(GithubIcon, {}));

    // `1.48.54A5.1` era um numero colado no meio do path: o navegador parava a leitura ali e o
    // icone saia como um arco. O desenho agora e o mark-github-16 do Octicons, que tem a largura
    // da marca (o path quebrado só chegava a 8 de 16).
    expect(GITHUB_ICON_PATH).not.toContain("1.48.54");
    expect(GITHUB_ICON_PATH).toContain("M6.766 11.328");
    expect(html).toContain(GITHUB_ICON_PATH);
  });

  it("e decorativo (aria-hidden) e usa currentColor, como os demais icones", () => {
    const html = renderToStaticMarkup(createElement(GithubIcon, { className: "h-4 w-4" }));
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('fill="currentColor"');
    expect(html).toContain('class="h-4 w-4"');
  });
});
