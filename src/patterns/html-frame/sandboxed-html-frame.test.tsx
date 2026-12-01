// @vitest-environment jsdom
import { act } from "react";

import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it } from "vitest";

import { SandboxedHtmlFrame } from "./sandboxed-html-frame.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const container = document.createElement("div");
document.body.append(container);
const root = createRoot(container);

afterEach(() => act(() => root.render(null)));

const srcDoc = (props: {
  autoHeight?: boolean;
  clip?: boolean;
  stretchFirstChild?: boolean;
  containerType?: boolean;
}) => {
  act(() =>
    root.render(
      <SandboxedHtmlFrame html="<div>capa</div>" title="Capa" theme="light" {...props} />,
    ),
  );
  return container.querySelector("iframe")?.getAttribute("srcdoc") ?? "";
};

describe("SandboxedHtmlFrame height", () => {
  it("hands a fixed height down, so the author's height:100% fills a cover", () => {
    expect(srcDoc({ autoHeight: false })).toContain("html,body{margin:0;height:100%;");
    expect(srcDoc({ clip: true })).toContain("html,body{margin:0;height:100%;");
  });

  it("stretches the first child of body in a fixed-height frame (banner cover)", () => {
    expect(srcDoc({ autoHeight: false })).toContain("body>:first-child{min-height:100%}");
    expect(srcDoc({ clip: true })).toContain("body>:first-child{min-height:100%}");
  });

  it("leaves a frame that grows with its content at its content height", () => {
    expect(srcDoc({})).not.toContain("height:100%");
    expect(srcDoc({})).not.toContain("body>:first-child");
  });

  it("a reading window keeps the author's first child at its natural height", () => {
    // Janela de leitura (prévia do editor, página no post): o primeiro filho é conteúdo de página.
    // Esticá-lo empurrava o resto da página para fora do quadro — a prévia mostrava só o primeiro
    // bloco, gigante, e o sumiço do resto parecia corte na metade.
    const doc = srcDoc({ autoHeight: false, stretchFirstChild: false });
    expect(doc).toContain("html,body{margin:0;");
    expect(doc).not.toContain("body>:first-child");
  });

  it("a page frame hands the current window down, so size-dependent page CSS works", () => {
    // A vitrine publicada é HTML de página inteira (às vezes um div de 100%): ele precisa receber
    // a altura da janela para medirem barra de rolagem, 50vh e sticky antes da medida final.
    expect(srcDoc({ containerType: true })).toContain("html,body{margin:0;height:100%;");
    // O primeiro filho é conteúdo de página: esticá-lo empurraria o resto para fora do quadro.
    expect(srcDoc({ containerType: true })).not.toContain("body>:first-child");
    // Documento que cresce com o conteúdo continua sem altura imposta.
    expect(srcDoc({})).not.toContain("height:100%");
  });

  it("the page frame waits for the first measurement before painting", () => {
    act(() =>
      root.render(
        <SandboxedHtmlFrame html="<div>página</div>" title="Página" theme="light" containerType />,
      ),
    );
    const frame = container.querySelector("iframe");
    // Em jsdom o quadro não tem altura; o que o teste prende é a regra: sem medida, escondido.
    expect(frame?.style.visibility).toBe("hidden");
  });
});
