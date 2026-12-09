// @vitest-environment jsdom
import { act } from "react";

import { type Root, createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import fonteQuadro from "../../../../sandbox/kof-sandbox.html?raw";

import { PostPage } from "./post-page.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const PAGINA_COM_KOF = '<h1>oi</h1><script type="text/kof">main() { println("oi"); }</script>';
const PAGINA_SEM_KOF = "<h1>oi</h1>";
const FONTE_QUADRO = fonteQuadro;

/**
 * A escolha do quadro por página: página com KofScript roda no `KofHtmlFrame` (origem opaca,
 * independente da origem de conteúdo). Página sem Kof (ou sem corpo chegado) NÃO muda de
 * comportamento — o iframe de sempre.
 */
describe("PostPage", () => {
  let root: Root | null = null;
  let container: HTMLDivElement;

  beforeEach(() => {
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    act(() => root?.unmount());
    root = null;
    document.body.replaceChildren();
  });

  const renderizar = (props: Parameters<typeof PostPage>[0]) => {
    act(() => root?.render(<PostPage {...props} />));
  };

  // O quadro do Kof só monta depois de buscar o documento (`/kof/kof-sandbox.html`): o teste que
  // espera o quadro serve a fonte, e os outros só veem o `null` inicial.
  const esperarQuadro = async () => {
    await vi.waitFor(() => expect(quadro()?.hasAttribute("srcdoc")).toBe(true), { timeout: 2000 });
    return quadro()!;
  };

  const quadro = () => container.querySelector("iframe");

  it("página com KofScript troca pelo quadro do Kof, de origem opaca", async () => {
    vi.stubGlobal("fetch", async () => ({ ok: true, text: async () => FONTE_QUADRO }));
    renderizar({
      pageUrl: "https://paginas.exemplo.com/pages/p1",
      embedHeight: 400,
      frame: <div />,
      pageHtml: PAGINA_COM_KOF,
    });
    const frame = await esperarQuadro();
    // O documento vem do pacote (srcdoc), não da origem de conteúdo.
    expect(frame!.hasAttribute("src")).toBe(false);
    expect(frame!.getAttribute("srcdoc")).toContain("KofScript");
    // O corte é o sandbox SEM `allow-same-origin`: sem isso o quadro veria cookie e storage.
    const sandbox = frame!.getAttribute("sandbox") ?? "";
    expect(sandbox).toContain("allow-scripts");
    expect(sandbox).not.toContain("allow-same-origin");
  });

  it("página sem Kof continua no iframe de página comum", () => {
    renderizar({
      pageUrl: "https://paginas.exemplo.com/pages/p1",
      embedHeight: 400,
      frame: <div />,
      pageHtml: PAGINA_SEM_KOF,
    });
    const frame = quadro();
    expect(frame!.getAttribute("src")).toBe("https://paginas.exemplo.com/pages/p1");
    expect(frame!.getAttribute("sandbox")).toContain("allow-same-origin");
  });

  it("sem origem de conteúdo, a página com Kof roda no quadro do Kof (o reserva só para página sem Kof)", async () => {
    vi.stubGlobal("fetch", async () => ({ ok: true, text: async () => FONTE_QUADRO }));
    renderizar({
      pageUrl: null,
      embedHeight: 400,
      frame: <div data-testid="reserva" />,
      pageHtml: PAGINA_COM_KOF,
    });
    expect(container.querySelector('[data-testid="reserva"]')).toBeNull();
    expect((await esperarQuadro()).getAttribute("sandbox")).not.toContain("allow-same-origin");
  });

  it("sem origem de conteúdo e sem Kof, a página segue no quadro de reserva", () => {
    renderizar({
      pageUrl: null,
      embedHeight: 400,
      frame: <div data-testid="reserva" />,
      pageHtml: PAGINA_SEM_KOF,
    });
    expect(quadro()).toBeNull();
    expect(container.querySelector('[data-testid="reserva"]')).not.toBeNull();
  });

  it("corpo da página ainda não chegou: segue o iframe de sempre", () => {
    renderizar({
      pageUrl: "https://paginas.exemplo.com/pages/p1",
      embedHeight: 400,
      frame: <div />,
    });
    expect(quadro()!.getAttribute("src")).toBe("https://paginas.exemplo.com/pages/p1");
  });
});
