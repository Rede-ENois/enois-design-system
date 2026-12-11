import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";

import { documentoMontado, scriptDoDocumento, scriptsDoQuadro, sha256Base64 } from "./quadro.js";

const RAIZ = new URL("../../../../", import.meta.url);
const ler = (relativo: string) => readFileSync(new URL(relativo, RAIZ), "utf8");

/**
 * Roda a ponte como o navegador faria: o texto entregue, num escopo com `window` e `document` de
 * mentira — o pai anota o que chega por `postMessage` e o `load` é disparado na mão.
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
  const deCarga = escutas.get("load");
  if (deCarga) deCarga();
  return anuncios;
}

describe("quadro do KofScript", () => {
  const fonte = ler("sandbox/kof-sandbox.html");
  const runtime = ler("src/patterns/html-frame/kof/kof-runtime.mjs");

  it("os hashes do CSP são os SHA-256 do texto que o navegador entrega", async () => {
    const entregue = scriptDoDocumento(fonte);
    expect(entregue).toHaveLength(4);
    const pronto = await documentoMontado(fonte);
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

  it("nenhum dos inlines começa num comentário de HTML", () => {
    // O `textoInline` de antes do conserto tirava os comentários e cortava o HTML cru com o índice
    // do texto sem eles: os scripts saíam de dentro do comentário do módulo e do CSS. O CSP
    // recusava todos, e o quadro ficava calado.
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
    const [ponte, modulo, controlador, chamador] = scriptDoDocumento(fonte);
    expect(antigo("\n    <script>")).not.toBe(ponte);
    expect(antigo("\n    <script>")).not.toBe(controlador);
    expect(antigo("\n    <script>")).not.toBe(chamador);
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

  it("a base do documento é a própria origem: nenhum <base> do autor entra no quadro", () => {
    // Com `src`, o documento tem a origem dele (a do app) e link relativo aponta para o app. A CSP
    // tem `base-uri 'none'`, então o autor também não põe um `<base>` próprio.
    expect(fonte).not.toMatch(/<base\s/i);
    expect(fonte).toContain("base-uri 'none'");
  });

  it("o documento servido sai com os quatro hashes e sem placeholder", async () => {
    const pronto = await documentoMontado(fonte);
    const { ponte, modulo, controlador, chamador } = scriptsDoQuadro(fonte);
    expect(pronto).toContain(`script-src 'sha256-${await sha256Base64(ponte)}'`);
    expect(pronto).toContain(`'sha256-${await sha256Base64(modulo)}'`);
    expect(pronto).toContain(`'sha256-${await sha256Base64(controlador)}'`);
    expect(pronto).toContain(`'sha256-${await sha256Base64(chamador)}'`);
    // O CSP escrito no arquivo não muda de tamanho nem de lugar com os hashes: é o mesmo texto.
    expect(scriptDoDocumento(pronto)).toEqual(scriptDoDocumento(fonte));
  });

  it("a fonte do quadro tem as travas do isolamento", () => {
    expect(fonte).toContain("base-uri 'none'");
    expect(fonte).toContain("frame-ancestors 'self'");
    expect(fonte).toContain("connect-src 'none'");
    expect(fonte).toContain("form-action 'none'");
  });

  it("a ponte anuncia uma vez no parse e o módulo não sobra engolido", () => {
    const entregue = scriptDoDocumento(fonte);
    // O anúncio é só do parse: repetir dentro da mesma execução dobrava a mensagem no quadro.
    expect(anunciosDaPonte(entregue[0])).toEqual(["KOF_QUADRO_PRONTO"]);
    expect(entregue[0].trimEnd().endsWith("})();")).toBe(true);
    expect(entregue[1].trimEnd()).not.toContain("<html");
  });

  it("a tesoura da ponte não pega o controlador fora de string", () => {
    // A ponte apaga todo script clássico cujo texto cita a marca do script do autor. Um controlador
    // com a marca escrita de verdade seria apagado ENQUANTO roda (o meio de uma tag). O único lugar
    // que pode falar a marca é o chamador, que compara com ela montada de pedaços (`concat`).
    const [, , controlador, chamador] = scriptDoDocumento(fonte);
    const marca = ["KOF", "QUADRO", "_PRONTO"].join("");
    expect(controlador).toContain("function quadroIniciar()");
    expect(controlador).not.toContain(marca);
    expect(chamador).toContain("quadroIniciar();");
    expect(chamador).not.toContain(marca);
    // O chamador só chama depois do `load` (a troca do documento é tarefa de usuário, e os módulos
    // esperam ela): a marca já saiu do documento.
    expect(fonte.indexOf("quadroIniciar();")).toBeGreaterThan(
      fonte.indexOf('<script type="module">'),
    );
  });
});
