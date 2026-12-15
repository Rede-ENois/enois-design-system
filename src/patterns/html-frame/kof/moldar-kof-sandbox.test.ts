import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";

const RAIZ = new URL("../../../../", import.meta.url);
const ler = (relativo: string) => readFileSync(new URL(relativo, RAIZ), "utf8");

const fonte = () => ler("sandbox/kof-sandbox.html");

/** O CSS base do quadro, como está no documento servido. */
function cssBase(fonteDoQuadro: string) {
  const inicio = fonteDoQuadro.indexOf("<style>") + "<style>".length;
  return fonteDoQuadro.slice(inicio, fonteDoQuadro.indexOf("</style>", inicio));
}

/**
 * O quadro com uma página desenhada, como o módulo faz em `desenharSePossivel`: a `#pagina` recebe o
 * HTML do autor (num documento à parte, só o corpo e o `<style>` da cabeça vêm para cá).
 */
function quadroComPagina(html: string) {
  const { JSDOM } = createRequire(import.meta.url)("jsdom") as {
    JSDOM: new (html: string) => { window: Window & typeof globalThis };
  };
  const { window } = new JSDOM(
    `<!doctype html><html><head><style>${cssBase(fonte())}</style></head><body><div id="pagina"></div><div id="saida"></div></body></html>`,
  );
  const autor = new window.DOMParser().parseFromString(html, "text/html");
  for (const nó of Array.from(autor.head.childNodes)) window.document.head.append(nó.cloneNode(true));
  for (const nó of Array.from(autor.body.childNodes)) {
    window.document.getElementById("pagina")!.append(nó.cloneNode(true));
  }
  return window;
}

/**
 * O jsdom não faz layout. Aqui a `#pagina` mede a altura pedida (o conteúdo do autor) e a `#saida`
 * mede a dela, em fluxo, com a margem de cima do CSS base — e o DOCUMENTO mede a janela do quadro
 * (360px), como no navegador: o `scrollHeight` do documento nunca desce até a altura do conteúdo.
 */
function medirComoNavegador(win: Window, alturas: { pagina: number; saida: number }) {
  const vista = win.getComputedStyle.bind(win);
  const medir = (el: Element, topo: number, altura: number) =>
    Object.defineProperty(el, "getBoundingClientRect", {
      configurable: true,
      value: () => ({
        top: topo,
        bottom: topo + altura,
        left: 0,
        right: 0,
        width: 0,
        height: altura,
      }),
    });
  const pagina = win.document.getElementById("pagina")!;
  const saida = win.document.getElementById("saida")!;
  const fluxo = alturas.pagina + (parseFloat(vista(saida).marginTop) || 0);
  medir(pagina, 0, alturas.pagina);
  if (alturas.saida > 0) medir(saida, fluxo, alturas.saida);
  // A janela do quadro é o piso do documento, como no navegador.
  for (const alvo of [win.document.documentElement, win.document.body]) {
    Object.defineProperty(alvo, "scrollHeight", { configurable: true, value: 360 });
    Object.defineProperty(alvo, "offsetHeight", { configurable: true, value: 360 });
  }
}

/** O `avisarAltura` do módulo, rodado como está na fonte: devolve o que ele manda ao pai. */
function alturaAvisada(win: Window) {
  const fonteDoQuadro = fonte();
  const inicio = fonteDoQuadro.indexOf("let ultimaAltura = -1;");
  const fim = fonteDoQuadro.indexOf("if (typeof ResizeObserver", inicio);
  const trecho = fonteDoQuadro.slice(inicio, fim);
  const avisadas: number[] = [];
  const avisarAltura = new Function(
    "window",
    "document",
    "getComputedStyle",
    "responder",
    `${trecho}\nreturn avisarAltura;`,
  )(
    { innerHeight: 360 },
    win.document,
    win.getComputedStyle.bind(win),
    (_tipo: string, corpo: { altura: number }) => avisadas.push(corpo.altura),
  );
  avisarAltura();
  return avisadas;
}

describe("o quadro ocupa a caixa", () => {
  it("a página do autor encosta nas bordas: nada de folga em volta", () => {
    // Sem comentários: o do padding cita `innerPadding={false}` e as chaves dele atrapalham a conta.
    const css = cssBase(fonte()).replace(/\/\*[\s\S]*?\*\//g, "");
    // A faixa clara em volta de uma página de fundo próprio era o padding do corpo do quadro.
    expect(css).toMatch(/body\s*{[^{}]*padding:\s*0\s*;/);
    // Um `light-dark()` do CSS do autor só funciona com o `color-scheme` do quadro declarado.
    expect(css).toMatch(/color-scheme:\s*light dark;/);
  });

  it("o tema do app sobrescreve o esquema do sistema: o quadro escuta KOF_TEMA", () => {
    const fonte = ler("sandbox/kof-sandbox.html");
    // Sem `KOF_TEMA`, o `color-scheme: light dark` resolve pelo sistema operacional — tema escuro
    // no app com sistema claro dava página clara no tema escuro do app.
    expect(fonte).toContain('dados.tipo === "KOF_TEMA"');
    expect(fonte).toMatch(/document\.documentElement\.style\.colorScheme = tema;/);
    expect(fonte).toMatch(/dados\.token === api\.estado\.token/);
  });

  it("sem tema do pai, o esquema do documento declarado é o do sistema (o padrão de antes)", () => {
    expect(cssBase(fonte())).toMatch(/color-scheme:\s*light dark;/);
  });

  it("a altura é a do conteúdo com a margem do fim, não a do documento (que mede a janela)", () => {
    const win = quadroComPagina("<p>texto</p>");
    medirComoNavegador(win, { pagina: 100, saida: 100 });
    // 100 de página + 14 da margem da saída + 100 da saída = 214. O documento mede 360 (a janela).
    expect(alturaAvisada(win)).toEqual([214]);
  });

  it("a página encurtou: o aviso encolhe junto (o quadro do tamanho da janela acompanha)", () => {
    const comprida = quadroComPagina("<p>texto</p>");
    medirComoNavegador(comprida, { pagina: 900, saida: 100 });
    const curta = quadroComPagina("");
    medirComoNavegador(curta, { pagina: 40, saida: 0 });
    expect(alturaAvisada(comprida)).toEqual([1014]);
    expect(alturaAvisada(curta)).toEqual([40]);
  });
});
