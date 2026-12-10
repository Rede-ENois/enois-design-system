import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { documentoDoQuadro, quadroPronto, sha256Base64, textoInline } from "./quadro.js";

const RAIZ = new URL("../../../../", import.meta.url);
const ler = (relativo: string) => readFileSync(new URL(relativo, RAIZ), "utf8");

/**
 * O cadeado do quadro: os hashes do `srcdoc` montado no app (`quadro.ts`) e os do build têm de sair
 * do MESMO texto, e o interpretador embutido não pode fechar o `<script>` por dentro. Se qualquer um
 * mudar sem o outro, o CSP recusa o script em produção — aqui a falha é a hora certa de ver.
 */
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

  it("o interpretador embutido não fecha o <script> e confere com o pacote", () => {
    // O texto do módulo vai bem depois dos dois hashes do CSP: um `</script>` solto ali cortaria o
    // documento no meio (e o hash do módulo deixaria de casar).
    expect(runtime).not.toContain("</script");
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
});
