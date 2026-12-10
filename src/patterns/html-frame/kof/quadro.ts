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
import { createHash } from "node:crypto";

/** O caminho do documento na própria origem, ao lado do runtime e do pacote. */
export const CAMINHO_DOCUMENTO = "/kof/kof-sandbox.html";

/** URL absoluta do documento (a mesma regra do runtime e do pacote). */
export function urlDoDocumento(origem: string = ""): string {
  // `new URL("/kof/…", "/")` não vale (base sem esquema): origem vazia já É o caminho relativo.
  return origem === "" ? CAMINHO_DOCUMENTO : new URL(CAMINHO_DOCUMENTO, `${origem}/`).href;
}

/**
 * O texto de um `<script>` inline do quadro, pelo início EXATO da tag de abertura. A abertura é
 * procurada no HTML CRU, nunca no texto sem comentários: tirar os `<!-- -->` só encurta o arquivo e
 * desloca a tag certa, e o corte cai no comentário do CSS ou no do `<head>`. Comentário do HTML
 * dentro da tag (entre a abertura e o primeiro `</script>`) continua valendo como código dela.
 */
export function textoInline(html: string, abertura: string): string {
  const inicio = html.indexOf(abertura);
  const fim = html.indexOf("</script>", inicio + abertura.length);
  if (inicio < 0 || fim < 0) throw new Error(`kof-sandbox.html sem ${abertura}`);
  return html.slice(inicio + abertura.length, fim);
}

/**
 * O texto que o navegador entrega a cada `<script>` inline do quadro: da tag de abertura até o
 * fechamento MAIS PRÓXIMO, sem olhar comentário nem string — é o que o parser do HTML faz, e o hash
 * do CSP tem de sair daqui (um fechamento citado corta o script no meio para o CSP).
 */
export function scriptDoDocumento(html: string): string[] {
  const abre = /<script\b[^>]*>/gi;
  const fecha = /<\/script\s*>/gi;
  const textos: string[] = [];
  for (let achado = abre.exec(html); achado; achado = abre.exec(html)) {
    const inicio = achado.index + achado[0].length;
    fecha.lastIndex = inicio;
    const fecho = fecha.exec(html);
    const texto = fecho ? html.slice(inicio, fecho.index) : html.slice(inicio);
    if (texto.trim() !== "") textos.push(texto);
    if (!fecho) break;
    abre.lastIndex = fecha.lastIndex;
  }
  return textos;
}

/** A ponte e o módulo, na ordem do documento (o teste compara as duas com `textoInline`). */
export function scriptsDoQuadro(html: string): { ponte: string; modulo: string } {
  const [ponte, modulo] = scriptDoDocumento(html);
  if (ponte === undefined || modulo === undefined) {
    throw new Error("kof-sandbox.html sem a ponte e o módulo");
  }
  return { ponte, modulo };
}

/** CSP pede SHA-256 em base64 (`pacote.json` usa hex — cada um no seu formato). */
export function sha256Base64(texto: string): string {
  return createHash("sha256").update(texto, "utf8").digest("base64");
}

/** O quadro com os hashes no lugar (a mesma conta do build). Falha se um placeholder sobrar. */
export function quadroPronto(html: string): string {
  const { ponte, modulo } = scriptsDoQuadro(html);
  const hashModulo = sha256Base64(modulo);
  const hashPonte = sha256Base64(ponte);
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
export function documentoDoQuadro(fonte: string): string {
  const pronto = quadroPronto(fonte);
  const fechoDoCsp = pronto.indexOf("/>\n", pronto.indexOf("Content-Security-Policy"));
  if (fechoDoCsp < 0) throw new Error("kof-sandbox.html sem a meta do CSP");
  const corte = fechoDoCsp + 2;
  return `${pronto.slice(0, corte)}\n    <base target="_blank" />${pronto.slice(corte)}`;
}
