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

function e(modulo) {
  return modulo;
}
function r() {
  return { createContext: (valor) => ({ Provider() {}, _v: valor }) };
}
`;

/**
 * A porta de entrada que NÓS escrevemos em cima do interpretador oficial: mesma função \`Vt\` do
 * Playground, com o teto de passos por execução (o padrão do bundle são 10 milhões — o do produto é
 * o que o quadro pedir). Restaurar \`MAX_STEPS\` no \`finally\` importa: o teto é por script.
 */
const FRENTE = `
export const VERSAO = "${VERSAO_KOF}";

export async function executarKof(codigo, opcoes = {}) {
  const original = vt.MAX_STEPS;
  if (Number.isInteger(opcoes.maxPassos) && opcoes.maxPassos > 0) vt.MAX_STEPS = opcoes.maxPassos;
  try {
    return await Vt(codigo);
  } finally {
    vt.MAX_STEPS = original;
  }
}
`;

/** Onde a lista de exemplos do Playground começa — tudo antes dela é o interpretador. */
const MARCA_FIM = "var Ht=[";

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

function extrair(modulo) {
  const inicio = modulo.indexOf(MARCA_INICIO);
  const fim = modulo.indexOf(MARCA_FIM, inicio);
  if (inicio < 0 || fim < 0)
    throw new Error("módulo do Playground inesperado: marcas de corte não encontradas");
  // `MARCA_INICIO` começa com `;`: corta o `;` e mantém a declaração inteira (`var a=…,o=class…` é
  // UMA instrução — tirar o `var a=e(r(),1),` deixaria `o=` solto e o módulo não carregaria).
  const corpo = modulo.slice(inicio + 1, fim).trimEnd();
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
const corpo = extrair(modulo);
for (const [onde, trecho] of [
  ["procedencia", PROCEDENCIA],
  ["miolo", corpo],
  ["frente", FRENTE],
]) {
  if (trecho.toLowerCase().includes(FECHA_SCRIPT))
    throw new Error(`trecho ${onde} do interpretador contem fechamento de script`);
}
const runtime = PROCEDENCIA + "\n" + corpo + "\n" + FRENTE;
writeFileSync(CAMINHO_RUNTIME, runtime);

const pacote = {
  versao: VERSAO_KOF,
  fonte: {
    url: "https://koflang.github.io/playground",
    arquivo: "assets/playground-ew3SVigS.js",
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
