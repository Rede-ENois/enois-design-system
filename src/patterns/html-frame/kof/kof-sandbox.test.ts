import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";

import {
  documentoDoQuadro,
  quadroPronto,
  scriptDoDocumento,
  sha256Base64,
  textoInline,
} from "./quadro.js";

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

  it("os hashes do CSP são os SHA-256 da ponte e do módulo, e nada fica com placeholder", () => {
    const ponte = textoInline(fonte, "\n    <script>");
    const modulo = textoInline(fonte, '<script type="module">');
    const pronto = quadroPronto(fonte);
    expect(pronto).toContain(`'sha256-${sha256Base64(ponte)}'`);
    expect(pronto).toContain(`'sha256-${sha256Base64(modulo)}'`);
    expect(pronto).not.toContain("__KOF_SHA256_");
  });

  it("o hash do CSP é do texto que o navegador entrega ao script", () => {
    // O quadro já saiu com o hash da ponte calculado como o texto de módulo (a tag de abertura e o
    // comentário do `<head>` iam junto): o CSP recusava a ponte e o quadro nunca anunciava.
    const entregue = scriptDoDocumento(fonte);
    const pronto = quadroPronto(fonte);
    expect(entregue).toHaveLength(2);
    for (const texto of entregue) expect(pronto).toContain(`'sha256-${sha256Base64(texto)}'`);
    expect(textoInline(fonte, "\n    <script>")).toBe(entregue[0]);
    expect(textoInline(fonte, '<script type="module">')).toBe(entregue[1]);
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

  it("o <base> do pai entra no <head>, logo depois do CSP", () => {
    const doc = documentoDoQuadro(fonte);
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

  it("a ponte roda inteira com o texto que o navegador entrega", () => {
    // Um fechamento de script citado num comentário já derrubou a ponte: o parser corta o script ali,
    // o que sobra não parseia e o quadro nunca anuncia. Os dois scripts têm de chegar inteiros — a
    // ponte anuncia, o módulo carrega o interpretador — e o último texto do documento não pode ser um
    // resto que o navegador engole.
    const entregue = scriptDoDocumento(fonte);
    // Um "fechamento" de script citado no comentário do módulo já o cortou em duas partes no
    // navegador (a primeira parte parseia: erro só em tempo de execução, "Unexpected token '?'").
    expect(entregue).toHaveLength(2);
    expect(entregue[0]).toContain("KOF_QUADRO_PRONTO");
    expect(entregue[0].trimEnd().endsWith("})();")).toBe(true);
    // Dois fechamentos de verdade: um a mais cortaria o documento e o último texto viraria o resto
    // engolido pelo navegador (até o fim do arquivo, com o markup junto).
    expect(entregue[1].trimEnd()).not.toContain("<html");
    // e a ponte não só parseia: ela anuncia ao pai.
    expect(anunciosDaPonte(entregue[0])).toContain("KOF_QUADRO_PRONTO");
  });
});
