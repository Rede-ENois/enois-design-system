/**
 * O documento do quadro, a partir da fonte versionada em `sandbox/kof-sandbox.html`.
 *
 * O texto NÃO é embutido no módulo (`?raw`): o pacote roda também no Node puro (`test:dist` importa
 * o dist fora do bundler), e a fonte precisa continuar servível como arquivo estático. O build
 * (`scripts/montar-kof-dist.mjs`) grava o documento com a CSP escrita em `dist/kof/kof-sandbox.html`;
 * o pai só aponta o iframe para esse arquivo (`urlDoDocumento`) — o navegador do quadro não busca
 * nem monta nada.
 *
 * O cadeado: os hashes do documento e os do `pacote.json` saem do mesmo texto (comparação byte a
 * byte no teste `kof-sandbox.test.ts`) — nunca um quadro sem hash.
 */
import type { ScriptsDoQuadro } from "../../../types/patterns/kof-scripts-quadro.js";

/** O caminho do documento na própria origem, ao lado do runtime e do pacote. */
export const CAMINHO_DOCUMENTO = "/kof/kof-sandbox.html";

/** URL absoluta do documento (a mesma regra do runtime e do pacote). */
export function urlDoDocumento(origem: string = ""): string {
  // `new URL("/kof/…", "/")` não vale (base sem esquema): origem vazia já É o caminho relativo.
  return origem === "" ? CAMINHO_DOCUMENTO : new URL(CAMINHO_DOCUMENTO, `${origem}/`).href;
}

/**
 * Os inlines do quadro como o parser do HTML os entrega: o corpo de cada `<script>` vai da tag de
 * abertura até o fechamento MAIS PRÓXIMO, e a leitura segue DEPOIS dele. Nada de proibir trechos no
 * texto: se um comentário citar uma tag de abertura, o parser abre um script ali, e o hash do CSP é
 * o dessa leitura. Nenhum corpo pode começar num comentário de HTML — é o `scriptsDoQuadro` que
 * cobra isso.
 */
export function scriptDoDocumento(html: string): string[] {
  const corpos: string[] = [];
  const abre = /<script\b[^>]*>/gi;
  let achado = abre.exec(html);
  while (achado !== null) {
    const inicio = achado.index + achado[0].length;
    const fim = html.indexOf("</script>", inicio);
    if (fim < 0) throw new Error("script aberto sem fechamento no documento do quadro");
    corpos.push(html.slice(inicio, fim));
    abre.lastIndex = fim;
    achado = abre.exec(html);
  }
  return corpos;
}

/**
 * Os scripts do documento separados (ver `ScriptsDoQuadro`). A ponte vem primeiro (responde sem
 * token); o controlador, depois do módulo (script clássico: recebe as mensagens do pai desde o
 * parse, porque o módulo só roda depois dele).
 */
export function scriptsDoQuadro(html: string): ScriptsDoQuadro {
  const [ponte, modulo, controlador, chamador] = scriptDoDocumento(html);
  if (
    ponte === undefined ||
    modulo === undefined ||
    controlador === undefined ||
    chamador === undefined
  ) {
    throw new Error("kof-sandbox.html sem a ponte, o módulo, o controlador e o chamador");
  }
  for (const [nome, corpo] of [
    ["ponte", ponte],
    ["módulo", modulo],
    ["controlador", controlador],
    ["chamador", chamador],
  ] as const) {
    if (corpo.trimStart().startsWith("<!--")) {
      throw new Error(`o texto do ${nome} cai num comentário de HTML`);
    }
  }
  // A ponte apaga todo script cujo texto cita a marca do script do autor (o tipo da tag ou o nome do
  // anuncio). O controlador e o chamador do documento servido NAO podem citar nenhum dos dois: a
  // ponte os tiraria no `DOMContentLoaded`, e o quadro ficaria mudo. Os comentarios no fonte nao
  // entram na conta — o parser os entrega como texto de um script que nao e este.
  const marca = ["KOF", "QUADRO", "_PRONTO"].join("");
  if (controlador.includes(marca) || chamador.includes(marca)) {
    throw new Error("o controlador não pode citar a marca do script do autor fora de string");
  }
  return { ponte, modulo, controlador, chamador };
}

const BASE64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

/**
 * CSP pede SHA-256 em base64 (`pacote.json` usa hex — cada um no seu formato).
 *
 * Base64 daqui e não de `btoa`: o build e os testes rodam no Node, onde `btoa` não existe antes do
 * Node 16, e o teste do quadro roda nos dois (Node e jsdom).
 */
export async function sha256Base64(texto: string): Promise<string> {
  const bytes = new Uint8Array(
    await crypto.subtle.digest("SHA-256", new TextEncoder().encode(texto)),
  );
  let base64 = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const [a, b, c] = [bytes[i], bytes[i + 1], bytes[i + 2]];
    base64 += BASE64[a >> 2] + BASE64[((a & 3) << 4) | ((b ?? 0) >> 4)];
    if (b === undefined) {
      base64 += "==";
      break;
    }
    base64 += BASE64[((b & 15) << 2) | ((c ?? 0) >> 6)];
    if (c === undefined) {
      base64 += "=";
      break;
    }
    base64 += BASE64[c & 63];
  }
  return base64;
}

/**
 * O documento com a CSP escrita: o único ponto que sabe o papel de cada hash. Trava fechada — um
 * placeholder que sobrar, um documento sem os dois scripts ou um hash fora do CSP derrubam o build,
 * e o arquivo servido é sempre o dos textos que ele carrega.
 */
export async function documentoMontado(fonte: string): Promise<string> {
  const { ponte, modulo, controlador, chamador } = scriptsDoQuadro(fonte);
  const hashPonte = await sha256Base64(ponte);
  const hashModulo = await sha256Base64(modulo);
  const hashControlador = await sha256Base64(controlador);
  const hashChamador = await sha256Base64(chamador);
  if (!fonte.includes("'sha256-__KOF_SHA256_PONTE__'")) {
    throw new Error("o CSP do kof-sandbox.html não tem o lugar do hash da ponte");
  }
  if (!fonte.includes("'sha256-__KOF_SHA256_CONTROLADOR__'")) {
    throw new Error("o CSP do kof-sandbox.html não tem o lugar do hash do controlador");
  }
  if (!fonte.includes("'sha256-__KOF_SHA256_CHAMADOR__'")) {
    throw new Error("o CSP do kof-sandbox.html não tem o lugar do hash do chamador");
  }
  const pronto = fonte
    .replace("__KOF_SHA256_PONTE__", hashPonte)
    .replace("__KOF_SHA256_SCRIPT__", hashModulo)
    .replace("__KOF_SHA256_CONTROLADOR__", hashControlador)
    .replace("__KOF_SHA256_CHAMADOR__", hashChamador);
  if (pronto.includes("__KOF_SHA256_")) throw new Error("sobraram placeholders de hash no quadro");
  if (!pronto.includes(`'sha256-${hashPonte}'`)) throw new Error("o CSP não tem o hash da ponte");
  if (!pronto.includes(`'sha256-${hashModulo}'`)) throw new Error("o CSP não tem o hash do módulo");
  if (!pronto.includes(`'sha256-${hashControlador}'`))
    throw new Error("o CSP não tem o hash do controlador");
  if (!pronto.includes(`'sha256-${hashChamador}'`))
    throw new Error("o CSP não tem o hash do chamador");
  return pronto;
}
