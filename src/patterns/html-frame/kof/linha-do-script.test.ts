// @vitest-environment node
import { webcrypto } from "node:crypto";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";

import { scriptDoDocumento } from "./quadro.js";

// O jsdom não publica tipos; aqui só a forma usada.
const { JSDOM } = createRequire(import.meta.url)("jsdom") as {
  JSDOM: new (
    html: string,
    opcoes: { runScripts: "outside-only" },
  ) => {
    window: Window & typeof globalThis;
  };
};

/**
 * O corpo do `text/kof` chega ao interpretador como o autor escreveu; o que o quadro acrescenta e
 * a linha do HTML no texto do erro. O codigo abaixo e o do quadro, copiado do modulo na hora.
 */
const fonte = readFileSync(
  new URL("../../../../sandbox/kof-sandbox.html", import.meta.url),
  "utf8",
);
const pegar = (nome: string): string => {
  const inicio = fonte.indexOf(`      function ${nome}`);
  if (inicio < 0) throw new Error(`o quadro não tem ${nome}`);
  return fonte.slice(inicio, fonte.indexOf("\n      }\n", inicio) + 8);
};
const { linhaDoHtmlDoErro } = new Function(
  `${pegar("linhaDoHtmlDoErro")}\nreturn { linhaDoHtmlDoErro };`,
)() as { linhaDoHtmlDoErro: (texto: string, linha: number) => string };

/**
 * O modulo do quadro num `window` de jsdom com o `parent` de mentira. O controlador de verdade e um
 * script classico que roda no parse; nele o modulo entrega a API — a ponte de mentira so anota o que
 * chegou.
 */
function quadro() {
  const dom = new JSDOM(
    '<!doctype html><html><body><div id="pagina"></div><div id="saida"></div></body></html>',
    { runScripts: "outside-only" },
  );
  const janela = dom.window;
  const posts: Array<Record<string, unknown>> = [];
  Object.defineProperty(janela, "parent", {
    value: { postMessage: (m: Record<string, unknown>) => posts.push(m) },
  });
  // O jsdom não tem `crypto.subtle`, e a ponte fala `crypto.randomUUID`.
  Object.defineProperty(janela, "crypto", { value: webcrypto, configurable: true });
  const [ponte, modulo] = scriptDoDocumento(fonte);
  janela.eval(ponte);
  // O que o módulo entrega ao controlador: ele recebe a API e sabe que o módulo sumiu.
  const controlador: string[] = [];
  const ponteDoQuadro = (
    janela as unknown as {
      __enoisKofPonte: { moduloChegou: (api: object) => void; moduloSumiu: () => void };
    }
  ).__enoisKofPonte;
  ponteDoQuadro.moduloChegou = (api: object) =>
    controlador.push(`chegou:${Object.keys(api).join("|")}`);
  ponteDoQuadro.moduloSumiu = () => controlador.push("sumiu");
  janela.eval(modulo);
  return { janela, controlador, tipos: () => posts.map((p) => p.tipo) };
}

describe("a linha do script Kof no quadro", () => {
  it("o erro do Kof (linha do script) vira a linha do HTML", () => {
    // O script abre na linha 3 do HTML: a linha 2 do codigo e a 4 do documento.
    expect(linhaDoHtmlDoErro("✕ `x` não declarada (linha 2) [SEM011]", 3)).toBe(
      "✕ `x` não declarada (linha 4) [SEM011]",
    );
    // Erro sem linha (ou texto sem o padrao) passa como veio.
    expect(linhaDoHtmlDoErro("✕ comentário de bloco não terminado [LEX001]", 3)).toBe(
      "✕ comentário de bloco não terminado [LEX001]",
    );
  });

  it("o corpo do autor vai como está para o interpretador (multi-linha, //, blocos, tipos)", async () => {
    // A leitura só recorta: nada de virar uma linha (o `//` comeria o resto). Aqui o interpretador
    // oficial roda o texto tal e qual, e o erro volta com a linha do HTML.
    const { executarKof } = (await import("./kof-runtime.mjs")) as {
      executarKof: (c: string, o: object) => Promise<{ output: string; error?: string }>;
    };
    const codigo = [
      "// banner do evento",
      'val nome: String = "ana"',
      "/* gera",
      "   o banner */",
      "if (true) {",
      "  println(nome);",
      "}",
      "println(naoExiste);",
    ].join("\n");
    const bom = codigo.split("\n").slice(0, 7).join("\n");
    expect((await executarKof(bom, { maxPassos: 4000 })).output).toBe("ana");
    const falha = await executarKof(codigo, { maxPassos: 4000 });
    expect(falha.error).toContain("(linha 8)");
    // O script abre na linha 4 do documento: a linha 8 do codigo e a 11 do HTML.
    expect(linhaDoHtmlDoErro(falha.error ?? "", 4)).toContain("(linha 11)");
  });

  it("o módulo do quadro roda em pé e entrega a API ao controlador", () => {
    const { tipos, controlador } = quadro();
    // A ponte anunciou no parse e o módulo repetiu; depois da entrega, quem fala com o pai é o
    // controlador — aqui, só a entrega da API (o desenho da página é o teste do Chrome).
    expect(tipos()).toContain("KOF_QUADRO_PRONTO");
    expect(controlador).toEqual([
      "chegou:carregarRuntime|receberRuntime|falharRuntime|iniciar|pronto|mensagem|receberTema",
      "sumiu",
    ]);
  });
});
