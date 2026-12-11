import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Textarea } from "./textarea";

describe("Textarea", () => {
  it("não pinta as marcas do corretor no campo (É Nóis #1225)", () => {
    // O atributo é `spellCheck`/`autoCorrect` do React; no DOM sai em minúsculas.
    const markup = renderToStaticMarkup(<Textarea aria-label="Texto" />).toLowerCase();

    expect(markup).toContain('spellcheck="false"');
    expect(markup).toContain('autocorrect="off"');
  });
});
