import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";

import { documentoDoQuadro, quadroPronto, scriptDoDocumento, sha256Base64 } from "./quadro.js";

const RAIZ = new URL("../../../../", import.meta.url);
const ler = (relativo: string) => readFileSync(new URL(relativo, RAIZ), "utf8");

/**
 * Roda a ponte como o navegador faria: o texto entregue, num escopo com `window` e `document` de
 * mentira — o pai anota o que chega por `postMessage` e o `DOMContentLoaded` é disparado na mão.
 */
function anunciosDaPonte(texto: string): string[] {
  const anuncios: string[] = [];
  const escutas = new Map<string, () => void>();
  const janela = {
    parent: { postMessage: ({ tipo }: { tipo: string }) => anuncios.push(tipo) },
    addEventListener: () => undefined,
  };
  const documento = {
    addEventListener: (tipo: string, ouvinte: () => void) => escutas.set(tipo, ouvinte),
    querySelectorAll: () => [
      { type: "", textContent: texto, remove: vi.fn() },
      { type: "module", textContent: "", remove: vi.fn() },
    ],
  };
  new Function("window", "document", "crypto", texto)(janela, documento, {
    randomUUID: () => "chave-de-teste",
  });
  const deCarga = escutas.get("DOMContentLoaded");
  if (deCarga) deCarga();
  return anuncios;
}

describe("quadro do KofScript", () => {
  const fonte = ler("sandbox/kof-sandbox.html");
  const runtime = ler("src/patterns/html-frame/kof/kof-runtime.mjs");

  it("os hashes do CSP são os SHA-256 do texto que o navegador entrega", async () => {
    const entregue = scriptDoDocumento(fonte);
    expect(entregue).toHaveLength(2);
    const pronto = await quadroPronto(fonte);
    for (const texto of entregue) {
      expect(pronto).toContain(`'sha256-${await sha256Base64(texto)}'`);
    }
    expect(pronto).not.toContain("__KOF_SHA256_");
    // e os dois textos rodam de verdade: a ponte anuncia, o módulo fala o protocolo.
    expect(anunciosDaPonte(entregue[0])).toContain("KOF_QUADRO_PRONTO");
    expect(entregue[1]).toContain("KOF_INICIAR");
  });

  // O front monta este componente no navegador; um import de `node:*` chega lá como módulo vazio
  // (o bundler externaliza) e a conta do hash some — foi assim que a qa mostrou "estático dentro
  // de comentário ou string" com o documento buscado e nenhum `srcdoc`.
  it("o quadro não depende de `node:*`: a conta do hash é a do navegador", () => {
    const quadros = [
      "src/patterns/html-frame/kof/quadro.ts",
      "src/patterns/html-frame/kof/kof-html-frame.tsx",
    ];
    for (const arquivo of quadros) expect(ler(arquivo)).not.toMatch(/from ["']node:/);
  });

  it("nenhum dos dois inlines começa num comentário de HTML", () => {
    // O `textoInline` de antes do conserto tirava os comentários e cortava o HTML cru com o índice
    // do texto sem eles: módulo e ponte saíam de dentro do comentário do módulo e do CSS. O CSP
    // recusava os dois, e o quadro ficava calado.
    const entregue = scriptDoDocumento(fonte);
    for (const texto of entregue) expect(texto.trimStart()).not.toMatch(/^<!--/);
    // Do comentário do `<head>` até a ponte não pode nascer outro comentário: o parser fecharia o
    // primeiro cedo e o texto até a ponte sairia da página (o `<title>` sumia junto).
    const cabeca = fonte.slice(fonte.indexOf("<!--"), fonte.indexOf("</head>"));
    const corpo = cabeca.slice(4, cabeca.indexOf("-->"));
    expect(cabeca.match(/<!--/g)).toHaveLength(1);
    expect(corpo).not.toContain("--");
  });

  it("o controle: a conta antiga (comentários fora, índice no HTML cru) erra o texto", () => {
    const antigo = (abertura: string) => {
      const inicio = fonte.replace(/<!--[\s\S]*?-->/g, "").indexOf(abertura);
      const fim = fonte.indexOf("</script>", inicio + abertura.length);
      return fonte.slice(inicio + abertura.length, fim);
    };
    const [ponte, modulo] = scriptDoDocumento(fonte);
    expect(antigo("\n    <script>")).not.toBe(ponte);
    expect(antigo('<script type="module">')).not.toBe(modulo);
  });

  it("o interpretador embutido confere com o pacote", () => {
    // O texto dele vai no módulo, depois dos hashes do CSP (a tag citada dentro dele está coberta
    // pelo teste dos scripts abaixo).
    const pacote = JSON.parse(ler("src/patterns/html-frame/kof/pacote.json")) as {
      sha256Runtime: string;
      arquivo: { sha256: string };
    };
    const hash = createHash("sha256").update(runtime, "utf8").digest("hex");
    expect(hash).toBe(pacote.sha256Runtime);
    expect(hash).toBe(pacote.arquivo.sha256);
  });

  it("o <base> do pai entra no <head>, logo depois do CSP", async () => {
    const doc = await documentoDoQuadro(fonte);
    expect(doc.split('<base target="_blank" />')).toHaveLength(2);
    expect(doc.indexOf('<base target="_blank" />')).toBeLessThan(doc.indexOf("</head>"));
    expect(doc.indexOf('<base target="_blank" />')).toBeGreaterThan(
      doc.indexOf("Content-Security-Policy"),
    );
  });

  it("a fonte do quadro tem as travas do isolamento", () => {
    expect(fonte).toContain("base-uri 'none'");
    expect(fonte).toContain("frame-ancestors 'self'");
    expect(fonte).toContain("connect-src 'none'");
    expect(fonte).toContain("form-action 'none'");
  });

  it("a ponte anuncia uma vez no parse e o módulo não sobra engolido", () => {
    const entregue = scriptDoDocumento(fonte);
    // O anúncio é só do parse: repetir dentro da mesma execução dobrava a mensagem no `srcdoc`.
    expect(anunciosDaPonte(entregue[0])).toEqual(["KOF_QUADRO_PRONTO"]);
    expect(entregue[0].trimEnd().endsWith("})();")).toBe(true);
    expect(entregue[1].trimEnd()).not.toContain("<html");
  });
});
