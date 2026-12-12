// Gera `src/patterns/html-frame/kof/kof-runtime.mjs` a partir do bundle do Playground oficial e
// registra a procedência em `src/patterns/html-frame/kof/pacote.json`.
//
//   node scripts/kof-runtime.mjs            # regenera e imprime versão + SHA-256
//   node scripts/kof-runtime.mjs --verificar # só confere: o arquivo commitado tem o SHA registrado?
//
// O que é copiado: lexer, parser, checker e o interpretador (`Vt`/`run`) do módulo
// `assets/playground-<hash>.js` publicado em https://koflang.github.io/playground — literalmente,
// do início do módulo até antes da lista de exemplos (`var Ht=[`). O que é escrito por nós: o
// comentário de procedência no topo do arquivo. O resto (fronteira de entrada/saída, teto de
// passos, import) fica no documento do quadro (`sandbox/kof-sandbox.html`), que USA este módulo.
//
// O build do pacote não roda node (o manifest publicado não carrega scripts — ver
// `src/publish-manifest.test.ts`): o arquivo vai para `dist/kof/` como está, e é o script do front
// que monta a pasta `kof/` publicada.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";

// A FRENTE (o que o quadro importa) sai logo depois do miolo. O interpretador roda num `blob:` com
// a CARA da propria pagina (é o texto que o quadro entrega ao `import()`), entao um
// `</script` soletrado em qualquer lugar do texto — comentario de procedencia incluido — fecharia o
// script do quadro. Escrito separado de proposito: aqui a sequencia nunca aparece inteira.
const FECHA_SCRIPT = "<" + "/script";

const CAMINHO_RUNTIME = new URL("../src/patterns/html-frame/kof/kof-runtime.mjs", import.meta.url);
const CAMINHO_PACOTE = new URL("../src/patterns/html-frame/kof/pacote.json", import.meta.url);

/** Versão do Kof que o Playground publica (o rodapé da página e o CHANGELOG do KofLang). */
const VERSAO_KOF = "0.8.1";

/**
 * As funções do bundle que o interpretador usa direto — provam que o trecho copiado é o inteiro
 * e não um pedaço (cada uma é usada em caminhos diferentes de `run`).
 */
const SIMBOLOS_EXIGIDOS = [
  "var vt=class",
  "async function Vt(",
  "function Se(",
  "async run()",
  "class extends Error{code;line",
];

const PROCEDENCIA = `/**
 * KofScript no quadro — o interpretador Kof do Playground oficial, e só ele.
 *
 * Fonte: https://koflang.github.io/playground (KofLang, Kof ${VERSAO_KOF}, GPLv3). O miolo abaixo é o
 * bundle publicado — lexer, parser, checker e o interpretador \`Vt\`/\`run\` — copiado LITERALMENTE.
 * Não escrevemos um segundo parser, compilador ou interpretador: a semântica é a do oficial, a
 * mesma que roda no backend KofJS.
 *
 * Gerado por \`scripts/kof-runtime.mjs\`; não edite à mão. O comentário e a versão ficam aqui e em
 * \`pacote.json\` (versão, SHA-256 da fonte e deste arquivo).
 *
 * As duas funções antes do miolo são os stubs do mecanismo de import do bundle: o trecho começa em
 * \`var a=e(r(),1)\` (o \`createContext\` do React que a UI do Playground usa). O interpretador não
 * toca em \`a\`, e o miolo não importa mais nada — os stubs existem só para o módulo carregar.
 *
 * O que o bundle oficial NÃO tem e este arquivo NÃO abre: \`fetch\`/rede, \`eval\`, \`Function\`,
 * timers, banco, arquivo e qualquer acesso ao \`window\` do quadro ou acima dele. O código do autor
 * roda dentro de \`run()\`; o quadro (não o script) decide o que fazer com a saída.
 */
`;

/**
 * A porta de entrada que NÓS escrevemos em cima do interpretador oficial, e a única coisa que o
 * miolo copiado recebe a mais: o \`ui\` (o DOM da própria página do post) no escopo de \`main\`.
 *
 * A semântica do Kof — parser, checker, operadores, stdlib, erros, linhas — é a do miolo, intacta.
 * Os pontos em que a subclasse olha um valor hospedeiro (\`SELO_HOSPEDEIRO\`) antes do oficial são o
 * mesmo caminho que o oficial usa para qualquer função (campo → chamada → \`invoke\`), com o mesmo
 * prazo e o mesmo teto; tudo o mais vai direto ao oficial. Não há segundo interpretador, nem
 * tradução de código, nem mudança nas regras da linguagem.
 *
 * O adaptador (\`criarUi\`) mora no quadro (\`sandbox/kof-sandbox.html\`), que é quem tem o documento:
 * aqui ficam só o protocolo objeto → função, a declaração de \`ui\` no escopo do \`main\` e a recusa
 * (erro do Kof, com código) de um retorno que chega depois de a página ter acabado.
 */
const FRENTE = `
export const VERSAO = "${VERSAO_KOF}";

/** O selo dos valores hospedeiros: o objeto \`ui\` e as funções dele, feitos por nós. */
const SELO_HOSPEDEIRO = Symbol.for("kof.hospedeiro");

/**
 * Os limites da interação, iguais no quadro, no CI e na documentação. A soma dos passos de um
 * script (execução e operações \`ui\`) é o teto do quadro; ouvintes e elementos são contados por
 * script; operações e eventos são janelas de um segundo.
 */
export const LIMITES_UI = Object.freeze({
  passosPorScript: 400000,
  ouvintes: 50,
  elementos: 500,
  operacoesPorSegundo: 500,
  eventosPorSegundo: 50,
  passosPorOperacao: 10,
});

/** O texto de um valor Kof, como o oficial o imprime (o \`I\` do miolo). */
export const formatarKof = (valor) => I(valor);

/** O erro do oficial como texto, e o de uma operação \`ui\` com o código e a linha. */
export function formatarErroKof(erro) {
  if (erro && erro.ui === true)
    return \`✕ \${erro.message} (linha \${erro.kofLinha ?? 1}) [\${erro.code ?? "UI000"}]\`;
  return Bt(erro);
}

/** O teto de passos do script (o teto do quadro, que o pai pode baixar por \`maxPassos\`). */
export function tetoDoScript() {
  return vt.MAX_STEPS;
}

/** Um valor hospedeiro: sem chave enumerável (o Kof não o imprime nem o inspeciona como objeto). */
export function seloHospedeiro(valor) {
  Object.defineProperty(valor, SELO_HOSPEDEIRO, { value: true, configurable: false });
  return valor;
}
export function ehHospedeiro(valor) {
  return typeof valor === "object" && valor !== null && valor[SELO_HOSPEDEIRO] === true;
}

/** Um erro de \`ui\`: \`ui: true\` (sai pelo formatador do Kof) e o código \`UI…\` da recusa. */
export function erroUi(mensagem, codigo) {
  const erro = new Error(mensagem);
  erro.ui = true;
  erro.code = codigo;
  return erro;
}

/**
 * Uma chamada \`ui.*\` que falha vira um valor de recusa: o Kof lança no \`invoke\` seguinte (antes de
 * a chamada encadeada — \`ui.textoDe("x").toUpperCase()\` — chegar no miolo), e o erro sai do
 * \`executarKof\` como erro do Kof em vez de escapar como erro do JavaScript.
 */
const recusa = (erro) => ({ __kof: true, kind: "uiRecusa", erro });

/** O erro de \`ui\` leva a linha em que o script o chamou (a do nó, 1-based, como as do oficial). */
function comLinha(erro, linha) {
  if (erro && erro.ui === true) {
    if (erro.kofLinha === undefined) erro.kofLinha = linha ?? 1;
    return erro;
  }
  const novo = erroUi(String(erro && erro.message ? erro.message : erro), "UI099");
  novo.kofLinha = linha ?? 1;
  return novo;
}

/** O objeto \`ui\` de um script sem DOM (fora do quadro): qualquer uso falha com código \`UI000\`. */
export function uiSemDom() {
  const objeto = {
    hospedeiro() {
      throw erroUi("ui: o DOM desta página não está disponível neste script", "UI000");
    },
  };
  return seloHospedeiro(objeto);
}

/**
 * O interpretador do quadro. O \`main\` ganha \`ui\` no escopo da raiz quando o chamador passa um
 * adaptador (\`executarKof(codigo, { ui })\`); os retornos dos ouvintes rodam no mesmo interpretador,
 * pelo \`invocarKof\`, com o evento do momento em \`entrega\`.
 */
class KofQuadro extends vt {
  uiDaRaiz = null;
  uiNaRaizValor = null;
  /** O evento que o retorno em andamento atende (o do clique/entrada que chegou agora). */
  entrega = null;
  /**
   * O diário da execução: cada operação \`ui\` que falhou, com a linha e o código. O oficial
   * engole o erro de um \`spawn\` (e o \`__kofthrow\` dele não sabe de \`ui\`), então é este diário que
   * devolve a recusa ao script, com a linha do nó.
   */
  falhas = [];

  registrar(falha) {
    this.falhas.push(falha);
    if (this.falhas.length > 64) this.falhas.shift();
  }

  ultimaFalha() {
    return this.falhas.length > 0 ? this.falhas[this.falhas.length - 1] : null;
  }

  async execBlock(bloco, escopo, self) {
    // O \`main\` é o corpo de \`run\` (raiz sem pai, \`self\` nulo). Os retornos chamados pelo
    // \`invocarKof\` passam pelo \`callFn\`, que abre uma raiz nova SEM o escopo de quem os registrou:
    // \`ui\` é declarada em toda raiz, e a mesma instância do adaptador serve aos dois.
    if (this.uiDaRaiz !== null && escopo.parent === null && !escopo.has("ui")) {
      if (this.uiNaRaizValor === null)
        this.uiNaRaizValor =
          typeof this.uiDaRaiz === "function" ? this.uiDaRaiz(this) : this.uiDaRaiz;
      escopo.declare("ui", this.uiNaRaizValor);
    }
    return super.execBlock(bloco, escopo, self);
  }

  getField(objeto, campo, linha, escopo, self) {
    if (ehHospedeiro(objeto)) {
      try {
        // O selo devolve a função do campo (ou falha com o código \`UI001\`).
        return objeto.hospedeiro(campo);
      } catch (erro) {
        // A recusa sai como VALOR: o \`invoke\` seguinte (a chamada \`ui.campo(...)\`) é quem a
        // lança como erro do Kof — um objeto solto aqui viraria "[object Object]".
        const falha = comLinha(erro, linha);
        this.registrar(falha);
        return recusa(falha);
      }
    }
    return super.getField(objeto, campo, linha, escopo, self);
  }

  async callMethod(objeto, nome, argumentos, escopo, self, linha) {
    // Um valor hospedeiro nunca passa pelo \`callMethod\` do oficial (que o confundiria com um
    // objeto de classe): ele acha o campo e chama pelo \`invoke\`, o caminho de toda função Kof.
    if (ehHospedeiro(objeto))
      return this.invoke(this.getField(objeto, nome, linha, escopo, self), argumentos, linha);
    return super.callMethod(objeto, nome, argumentos, escopo, self, linha);
  }

  async invoke(valor, argumentos, linha) {
    if (valor && valor.kind === "uiRecusa") {
      this.registrar(valor.erro);
      throw valor.erro;
    }
    if (ehHospedeiro(valor)) {
      try {
        return await valor.invocar(argumentos);
      } catch (erro) {
        const falha = comLinha(erro, linha);
        this.registrar(falha);
        throw falha;
      }
    }
    return super.invoke(valor, argumentos, linha);
  }

  /**
   * O \`run\` do oficial engole os erros de cada \`spawn\` (e só rejeita quando todos acabam). A
   * operação \`ui\` que falhou fica no diário e é relida no fim — a linha do nó e o código da recusa
   * não se perdem atrás de um "erro engolido".
   */
  /**
   * O \`run\` do oficial engole os erros de cada \`spawn\` (e só rejeita quando todos acabam). Dois
   * casos precisam da ajuda daqui: o \`throw\` de uma recusa (\`uiRecusa\` vira um \`__kofthrow\` que
   * não carrega o \`KofDiag\`), e o \`spawn\` que falhou (o oficial o engoliu). Em ambos, o diário
   * tem a recusa, com a linha e o código do nó.
   */
  async run() {
    this.falhas = [];
    try {
      return await super.run();
    } catch (erro) {
      const falha = this.ultimaFalha();
      if (falha && erro && typeof erro === "object" && erro.__kofthrow === true) throw falha;
      throw erro;
    }
  }

  desligar() {
    this.uiDaRaiz = null;
    this.uiNaRaizValor = null;
    this.entrega = null;
    this.falhas = [];
  }
}

/**
 * Executa UM script: o oficial, com o teto de passos pedido e, se o chamador passar \`opcoes.ui\`,
 * o adaptador do DOM no escopo de \`main\`. Devolve \`{ output, error, instancia }\`; toda exceção do
 * adaptador sai como erro do Kof, na linha em que o script chamou a operação. A instância fica
 * viva — é ela que os ouvintes chamam pelo \`invocarKof\`.
 */
export async function executarKof(codigo, opcoes = {}) {
  const fonte = String(codigo ?? "").replace(/\\r\\n/g, "\\n");
  if (!fonte.trim()) return { output: "", error: "código vazio", instancia: null };
  const original = vt.MAX_STEPS;
  if (Number.isInteger(opcoes.maxPassos) && opcoes.maxPassos > 0) vt.MAX_STEPS = opcoes.maxPassos;
  try {
    const instancia = new KofQuadro(Se(fonte), zt());
    instancia.uiDaRaiz = opcoes.ui === undefined ? uiSemDom() : opcoes.ui;
    const output = await instancia.run();
    // O \`spawn\` que falhou foi engolido pelo \`run\` do oficial: a recusa do diário é o erro do
    // script (fora do \`spawn\`, ela já teria escapado do \`run\`).
    const falha = instancia.ultimaFalha();
    if (falha) throw falha;
    return { output, instancia };
  } catch (erro) {
    return { output: "", error: formatarErroKof(erro), instancia: null };
  } finally {
    vt.MAX_STEPS = original;
  }
}

/**
 * Chama um retorno de ouvinte (a função que o script registrou) no MESMO interpretador: o teto de
 * passos é o do quadro (a soma com o \`main\` conta) e o prazo recomeça, porque a chamada chega
 * depois do \`main\`. O retorno é chamado sem argumentos — o evento do momento chega por
 * \`ui.atual()\`. Toda exceção sai como erro do Kof, com o código e a linha mais próxima.
 */
export async function invocarKof(instancia, retorno, opcoes = {}) {
  if (!instancia || typeof instancia.invoke !== "function")
    throw erroUi("ui: o script deste retorno não está mais ativo", "UI000");
  const antes = instancia.falhas.length;
  const linhaDoNo = Number.isInteger(opcoes.linha) && opcoes.linha > 0 ? opcoes.linha : 1;
  const anterior = instancia.entrega;
  instancia.entrega = opcoes.atual ?? null;
  instancia.deadline = Date.now() + vt.MAX_WALL_MS;
  try {
    return await instancia.invoke(retorno, []);
  } catch (erro) {
    const falhas = instancia.falhas.slice(antes);
    const nova = falhas.length > 0 ? falhas[falhas.length - 1] : null;
    throw comLinha(nova ?? erro, nova ? nova.kofLinha : linhaDoNo);
  } finally {
    instancia.entrega = anterior;
  }
}

/**
 * O evento que o retorno em andamento atende, como objeto Kof (\`id\`, \`valor\`, \`chave\`, \`enter\`).
 * Fora de um retorno (no \`main\`), é \`null\` — o script não "vê" cliques que ainda não chegaram.
 */
export function eventoAtual(instancia) {
  const evento = instancia ? instancia.entrega : null;
  if (!evento || typeof evento !== "object") return null;
  return {
    __kof: true,
    kind: "record",
    recType: "KofEvento",
    components: [
      { name: "id", value: String(evento.id ?? "") },
      { name: "valor", value: String(evento.valor ?? "") },
      { name: "chave", value: String(evento.chave ?? "") },
      { name: "enter", value: evento.enter === true },
    ],
  };
}

`;

/** Onde a lista de exemplos do Playground começa — tudo antes dela é o interpretador. */
const MARCA_FIM = "var Ht=[";

/**
 * Quando a lista de exemplos muda de nome entre publicações (o `Ht` do bundle mudou de hash mais de
 * uma vez), a fronteira é o ÚLTIMO `function` de nível de módulo antes do primeiro exemplo: o
 * interpretador é tudo antes dele. Usado só quando `MARCA_FIM` não aparece — e o corte resultante
 * ainda passa pela conferência dos símbolos exigidos.
 */
function cortePorExemplo(modulo, inicio) {
  const exemplo = modulo.indexOf("exemplo", inicio);
  if (exemplo < 0) return -1;
  return modulo.lastIndexOf("\nfunction ", exemplo);
}

/** O módulo começa importando React (`import…from"./index-…js";var a=e(r(),1),`); o corte é anterior. */
const MARCA_INICIO = ";var a=e(r(),1),";

function fonte() {
  const posicao = process.argv.indexOf("--fonte");
  const url = posicao > 0 ? process.argv[posicao + 1] : undefined;
  if (!url) {
    throw new Error(
      "Passe o caminho (ou URL) do módulo do Playground, ex.: node scripts/kof-runtime.mjs --fonte /tmp/playground.js",
    );
  }
  return readFileSync(url, "utf8");
}

function extrair(modulo, { jaCortado = false } = {}) {
  const inicio = jaCortado ? 0 : modulo.indexOf(MARCA_INICIO);
  if (inicio < 0)
    throw new Error("módulo do Playground inesperado: marca de início não encontrada");
  const porMarcador = jaCortado ? -1 : modulo.indexOf(MARCA_FIM, inicio);
  const fim =
    porMarcador >= 0 ? porMarcador : jaCortado ? modulo.length : cortePorExemplo(modulo, inicio);
  if (fim < 0 || fim <= inicio)
    throw new Error("módulo do Playground inesperado: marca do fim não encontrada");
  // `MARCA_INICIO` começa com `;`: corta o `;` e mantém a declaração inteira (`var a=…,o=class…` é
  // UMA instrução — tirar o `var a=e(r(),1),` deixaria `o=` solto e o módulo não carregaria).
  const corpo = modulo.slice(jaCortado ? 0 : inicio + 1, fim).trimEnd();
  const faltando = SIMBOLOS_EXIGIDOS.filter((simbolo) => !corpo.includes(simbolo));
  if (faltando.length > 0)
    throw new Error("trecho copiado está incompleto: " + faltando.join(", "));
  return corpo;
}

const sha256 = (texto) => createHash("sha256").update(texto).digest("hex");

if (process.argv.includes("--verificar")) {
  const pacote = JSON.parse(readFileSync(CAMINHO_PACOTE, "utf8"));
  const texto = readFileSync(CAMINHO_RUNTIME, "utf8");
  const atual = sha256(texto);
  if (atual !== pacote.sha256Runtime || atual !== pacote.arquivo.sha256) {
    throw new Error(`kof-runtime.mjs não confere com pacote.json (${atual})`);
  }
  if (texto.toLowerCase().includes(FECHA_SCRIPT))
    throw new Error("kof-runtime.mjs contem fechamento de script");
  console.log(`ok ${pacote.versao} ${atual}`);
  process.exit(0);
}

const modulo = fonte();
// O miolo já recortado (sem a frente de exemplo do Playground) também serve: tem a marca de
// início e acaba no fim do interpretador.
const corpo = extrair(modulo, { jaCortado: !modulo.includes(MARCA_FIM) && modulo.startsWith(";") });
for (const [onde, trecho] of [
  ["procedencia", PROCEDENCIA],
  ["miolo", corpo],
  ["frente", FRENTE],
]) {
  if (trecho.toLowerCase().includes(FECHA_SCRIPT))
    throw new Error(`trecho ${onde} do interpretador contem fechamento de script`);
}
// Os dois stubs do import do bundle entram DEPOIS do comentario e ANTES do miolo (que comeca
// com `var a=e(r(),1),` e sem eles nao carrega).
const STUBS = `function e(modulo) {
  return modulo;
}
function r() {
  return { createContext: (valor) => ({ Provider() {}, _v: valor }) };
}`;
const runtime = PROCEDENCIA + "\n" + STUBS + "\n" + corpo + "\n" + FRENTE;
writeFileSync(CAMINHO_RUNTIME, runtime);

const pacote = {
  versao: VERSAO_KOF,
  fonte: {
    url: "https://koflang.github.io/playground",
    // O hash do bundle muda quando o Playground republica: a procedência é o `sha256` da fonte
    // usada, e o nome do `assets/playground-<hash>.js` fica só quando a fonte foi baixada de lá.
    arquivo: process.env.KOF_FONTE_ASSET ?? "assets/playground.js",
    sha256: sha256(modulo),
  },
  licenca: "GPL-3.0",
  sha256Runtime: sha256(runtime),
  arquivo: {
    nome: "kof-runtime.mjs",
    sha256: sha256(runtime),
  },
};
writeFileSync(CAMINHO_PACOTE, JSON.stringify(pacote, null, 2) + "\n");
console.log(`gerado: Kof ${pacote.versao} · kof-runtime.mjs ${pacote.arquivo.sha256}`);
