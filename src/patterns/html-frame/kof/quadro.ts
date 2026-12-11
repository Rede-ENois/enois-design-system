/**
 * O documento do quadro (`srcdoc`), a partir da fonte versionada em `sandbox/kof-sandbox.html`.
 *
 * O texto NÃO é embutido no módulo (`?raw`): o pacote roda também no Node puro (`test:dist` importa
 * o dist fora do bundler), e a fonte precisa continuar servível como arquivo estático. O build
 * (`scripts/montar-kof-dist.mjs`) copia a fonte inteira para `public/kof/kof-sandbox.html`; quem
 * monta o `srcdoc` busca esse arquivo na própria origem, como o interpretador, e troca os hashes
 * ali. Antes de sair em `srcdoc`, o texto de `__KOF_SHA256_*` tem de ter sumido.
 *
 * O cadeado: os hashes daqui e os do `pacote.json` saem do mesmo texto (comparação byte a byte no
 * teste `kof-sandbox.test.ts`) — nunca um quadro sem hash.
 */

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
 * o dessa leitura. A soma dos corpos é o texto que o navegador executa, e nenhum deles pode começar
 * num comentário de HTML — é o `quadroPronto` que cobra isso.
 */
export function scriptDoDocumento(html: string): string[] {
  const abre = /<script\b[^>]*>/gi;
  const fecha = /<\/script\s*>/gi;
  const textos: string[] = [];
  for (let achado = abre.exec(html); achado; achado = abre.exec(html)) {
    const inicio = achado.index + achado[0].length;
    fecha.lastIndex = inicio;
    const fecho = fecha.exec(html);
    if (!fecho) {
      textos.push(html.slice(inicio));
      break;
    }
    textos.push(html.slice(inicio, fecho.index));
    abre.lastIndex = fecha.lastIndex;
  }
  return textos;
}

/** A ponte e o módulo, na ordem do documento. */
export function scriptsDoQuadro(html: string): { ponte: string; modulo: string } {
  const [ponte, modulo] = scriptDoDocumento(html);
  if (ponte === undefined || modulo === undefined) {
    throw new Error("kof-sandbox.html sem a ponte e o módulo");
  }
  return { ponte, modulo };
}

/**
 * CSP pede SHA-256 em base64 (`pacote.json` usa hex — cada um no seu formato).
 *
 * `crypto.subtle` e não `node:crypto`: o componente roda no navegador do front, e lá o bundler
 * externaliza `node:crypto` num módulo VAZIO (o padrão de aviso mudou de `createHash` em comentário
 * para a discussão do hash no CSS; os dois foram só no Node e passavam no CI).
 */
export async function sha256Base64(texto: string): Promise<string> {
  const bytes = new TextEncoder().encode(texto);
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  let binario = "";
  for (const byte of new Uint8Array(hash)) binario += String.fromCharCode(byte);
  return btoa(binario);
}

/**
 * O quadro com os hashes no lugar (a mesma conta do build). Falha se um placeholder sobrar ou se um
 * dos dois inlines começar em comentário: o `textoInline` de antes do conserto (comentários fora,
 * corte no HTML cru) devolvia exatamente isso, e o CSP bloqueava a ponte e o módulo calado.
 */
export async function quadroPronto(html: string): Promise<string> {
  const { ponte, modulo } = scriptsDoQuadro(html);
  for (const [nome, corpo] of [
    ["ponte", ponte],
    ["módulo", modulo],
  ] as const) {
    if (corpo.trimStart().startsWith("<!--")) {
      throw new Error(`o texto do ${nome} cai num comentário de HTML`);
    }
  }
  const hashModulo = await sha256Base64(modulo);
  const hashPonte = await sha256Base64(ponte);
  const pronto = html
    .replace("__KOF_SHA256_PONTE__", hashPonte)
    .replace("__KOF_SHA256_SCRIPT__", hashModulo);
  for (const hash of [hashModulo, hashPonte]) {
    if (!pronto.includes(`'sha256-${hash}'`)) throw new Error("placeholder do hash não aplicado");
  }
  if (pronto.includes("__KOF_SHA256_")) throw new Error("sobraram placeholders de hash no quadro");
  return pronto;
}

/**
 * O quadro como entra no `srcdoc`. O `<base>` do pai (logo depois do CSP do `<head>`) manda link
 * relativo para uma aba nova, como no `SandboxedHtmlFrame`; a CSP do documento tem
 * `base-uri 'none'`, então o autor não troca o `<base>` depois.
 *
 * O corte é pelo fim da `<meta>` do CSP, não por `</head>`: o documento cita `</head>` num
 * comentário do `<head>`, e um `replace` simples cairia lá.
 */
export async function documentoDoQuadro(fonte: string): Promise<string> {
  const pronto = await quadroPronto(fonte);
  const fechoDoCsp = pronto.indexOf("/>\n", pronto.indexOf("Content-Security-Policy"));
  if (fechoDoCsp < 0) throw new Error("kof-sandbox.html sem a meta do CSP");
  const corte = fechoDoCsp + 2;
  return `${pronto.slice(0, corte)}\n    <base target="_blank" />${pronto.slice(corte)}`;
}
