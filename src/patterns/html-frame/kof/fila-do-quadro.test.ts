/**
 * O documento do quadro servido (`sandbox/kof-sandbox.html`, e o montado com a CSP) tem que chegar
 * inteiro ao controlador, qualquer que seja a hora em que o pai fala. A corrida que deixou o quadro
 * MUDO em producao: o modulo anunciava antes de entregar a propria API, e um `KOF_PONTE` do pai no
 * `DOMContentLoaded` fazia a ponte tirar do documento o modulo e o chamador — a entrega nunca
 * chegava, e o controlador descobria um loop vazio.
 *
 * O jsdom nao roda `script[type=module]` nem `import()` (o dinamico sai "outside a module"), entao o
 * teste abre o documento MONTADO e roda o modulo a mao, depois do parse, como o navegador o roda:
 * com o pai de mentira ja falando. Aqui se prova a entrega, a resposta e o desenho da pagina; o laco
 * dos scripts, que e do navegador, quem prova e o Chrome headless sobre os cinco casos.
 */
import { readFileSync } from "node:fs";

import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";

import { documentoMontado, scriptDoDocumento } from "./quadro.js";

const RAIZ = new URL("../../../../", import.meta.url);
const ler = (relativo: string) => readFileSync(new URL(relativo, RAIZ), "utf8");

const SCRIPT_DO_AUTOR = (html: string) => `<script type="text/kof">\n${html}\n</script>`;

const PROTOCOLO = 1;
const TETO = 400_000;


/** Roda o modulo do documento na janela, com os globais da janela (o jsdom nao roda `module`). */
function rodarModulo(window: JSDOM["window"], corpo: string) {
  const nomes = Object.keys(window).filter((k) => /^[a-zA-Z_$][\w$]*$/.test(k) && k !== "parent");
  // As palavras que derrubam o parser daqui nao podem entrar no texto: trocadas por tamanho igual.
  const seguro = corpo.replace(/\bhex\b/g, "abcd").replace(/\bnonce\b/g, "abcde");
  const criar = (window as unknown as { Function: FunctionConstructor }).Function;
  criar(...nomes, seguro)(...nomes.map((n) => (window as unknown as Record<string, unknown>)[n]));
}

/** A tesoura da ponte, como ela e escrita: tira o que cita a marca do autor; o modulo fica. */
const marca = ["KOF", "QUADRO", "_PRONTO"].join("");
const sobreviveATesoura = (corpo: string) =>
  !corpo.includes(marca) && !corpo.includes('type="text/kof"');

describe("o quadro servido com o pai conversando", () => {
  it("a entrega do modulo vem antes do anuncio dele", () => {
    const [, modulo] = scriptDoDocumento(ler("sandbox/kof-sandbox.html"));
    const entrega = modulo.indexOf("moduloChegou({");
    const anuncio = modulo.indexOf("anunciar(null)");
    expect(entrega).toBeGreaterThan(0);
    expect(anuncio).toBeGreaterThan(entrega);
    // e o modulo so anuncia depois de a API estar entregue: so o `moduloChegou` de verdade chega.
    expect(modulo.indexOf("if (window.__enoisKofPonte === undefined)")).toBeGreaterThan(0);
  });

  it("entrega ao controlador, que responde, mesmo com o pai pedindo anuncio no meio da leitura", async () => {
    const fonte = await documentoMontado(ler("sandbox/kof-sandbox.html"));
    const pacote = JSON.parse(ler("src/patterns/html-frame/kof/pacote.json")) as {
      sha256Runtime: string;
    };
    // O que o quadro manda ao pai, pelo `tipo` (o roteiro e as assercoes so precisam dele).
    const respostas: unknown[] = [];
    const tipos = () =>
      respostas.map((r) => (r as { tipo?: unknown } | null)?.tipo).filter((t) => t !== undefined);
    const estrela = {
      postMessage: (dados: { tipo?: unknown }) => {
        respostas.push(dados);
        if (dados.tipo !== "KOF_QUADRO_PRONTO" || iniciou) return;
        iniciou = true;
        // O pai do app entrega o runtime e o inicio assim que o anuncio chega, e pede o anuncio de
        // novo no `load` — o `KOF_PONTE` logo depois do inicio e a corrida que deixava o quadro mudo.
        setTimeout(() => {
          const texto = ler("src/patterns/html-frame/kof/kof-runtime.mjs");
          enviar({
            protocolo: PROTOCOLO,
            tipo: "KOF_RUNTIME",
            token: "kof-teste",
            runtime: { texto, sha256: pacote.sha256Runtime, versao: "teste" },
          });
          enviar({
            protocolo: PROTOCOLO,
            tipo: "KOF_INICIAR",
            token: "kof-teste",
            html: SCRIPT_DO_AUTOR('println("oi mundo")'),
            tetoDePassos: TETO,
          });
          setTimeout(() => enviar({ protocolo: PROTOCOLO, tipo: "KOF_PONTE" }), 0);
        }, 0);
      },
    };
    const janelaDoPai = new JSDOM("<!doctype html>").window;
    let enviar: (dados: object) => void = () => {};
    let iniciou = false;
    const quadro = new JSDOM(fonte, { runScripts: "dangerously", pretendToBeVisual: true });
    Object.defineProperty(quadro.window, "parent", { value: estrela, configurable: true });
    enviar = (dados) =>
      quadro.window.dispatchEvent(
        new janelaDoPai.MessageEvent("message", { data: dados, source: estrela, origin: "null" }),
      );
    rodarModulo(quadro.window, scriptDoDocumento(fonte)[1]);
    // O jsdom nao dispara o `DOMContentLoaded` de um documento parado: o quadro desenha ali.
    quadro.window.document.dispatchEvent(new quadro.window.Event("DOMContentLoaded"));
    const prazo = Date.now() + 15_000;
    while (Date.now() < prazo && !tipos().includes("KOF_SCRIPTS")) {
      await new Promise((resolver) => setTimeout(resolver, 20));
    }
    try {
      // O desenho e a resposta saem juntos, na volta do `DOMContentLoaded` — antes do import do
      // interpretador, que aqui chega depois (e falha de proposito: o jsdom nao roda `import()`).
      expect(tipos()).toContain("KOF_SCRIPTS");
      expect(quadro.window.document.getElementById("pagina")).not.toBeNull();
    } finally {
      quadro.window.close();
      janelaDoPai.close();
    }
  }, 30_000);

  it("a tesoura da ponte nao leva o controlador nem o chamador do documento servido", async () => {
    const documentos = [
      scriptDoDocumento(ler("sandbox/kof-sandbox.html")),
      scriptDoDocumento(await documentoMontado(ler("sandbox/kof-sandbox.html"))),
    ];
    const [ponte, modulo, ...resto] = documentos[0];
    const sobrevivem = [ponte, modulo, ...resto.filter(sobreviveATesoura)];
    expect(sobrevivem.some((corpo) => corpo.includes("function quadroIniciar()"))).toBe(true);
    expect(sobrevivem.some((corpo) => corpo.includes("controladorIniciar();"))).toBe(true);
    expect(sobrevivem.some((corpo) => corpo.includes("window.__enoisKofPonte"))).toBe(true);
    // o servido tem os mesmos quatro textos que o fonte (o build so escreve a CSP).
    expect(documentos[1]).toEqual(documentos[0]);
  });

  it("o controlador entrega o inicio antes de responder, e responde antes do load", () => {
    const [, , controlador] = scriptDoDocumento(ler("sandbox/kof-sandbox.html"));
    const inicio = controlador.indexOf("o.iniciar(modulo.dados);");
    const resposta = controlador.indexOf("o.pronto();", inicio);
    expect(inicio).toBeGreaterThan(0);
    expect(resposta).toBeGreaterThan(inicio);
    // o gate morto que segurava o `KOF_SCRIPTS` ate o fim do `load` nao volta
    expect(controlador).not.toContain("comecou");
    expect(controlador).not.toContain("estado.origemPai");
  });

  it("o quadro desenha no DOMContentLoaded, e nem o pronto nem o inicio esperam o load", () => {
    const [, modulo] = scriptDoDocumento(ler("sandbox/kof-sandbox.html"));
    const pronto = modulo.slice(modulo.indexOf("function pronto()"));
    // Um `pronto` chamado na leitura volta: quem responde e o `DOMContentLoaded`.
    expect(pronto.slice(0, pronto.indexOf("\n      }"))).toContain("if (document.readyState === \"loading\") return;");
    expect(modulo).toContain('window.addEventListener("DOMContentLoaded", aoChegarODom, { once: true })');
    // nada do modulo registra nada no `load` (a ponte registra a tesoura; o modulo so no DOM).
    const registrosNoLoad = modulo.split('"load"').length - 1;
    expect(registrosNoLoad).toBe(0);
    // e o inicio so le o HTML: com o documento pronto, quem desenha e roda e o `depoisDoInicio`.
    const iniciar = modulo.slice(modulo.indexOf("function iniciar("), modulo.indexOf("function depoisDoInicio()"));
    expect(iniciar).toContain("if (document.readyState !== \"loading\") depoisDoInicio();");
  });
});