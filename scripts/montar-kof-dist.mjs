// Monta `dist/kof/` com os arquivos que a app serve (ver docs/kofscript-paginas.md):
//
//   kof-runtime.mjs     — o interpretador oficial gerado por `scripts/kof-runtime.mjs` (cópia pura);
//   pacote.json         — versão + SHA-256 do runtime (o pai busca e confere antes de entregar);
//   kof-sandbox.html    — o documento do quadro com a CSP JÁ escrita: os hashes dos dois scripts que
//                         ele carrega (a ponte e o módulo), calculados aqui (`quadro.ts`).
//
// A CSP é escrita no build e não no navegador de propósito: a app serve este arquivo como está,
// em `src` do iframe, e o `<meta>` dele é a política que manda (a app não manda `Content-Security-
// Policy` para `/kof/*`). Um texto de script novo exige um build novo — que é o que garante que os
// hashes no arquivo são dos textos que estão nele.
//
// O app copia `dist/kof/` para o `dist/kof` (e o `public/kof` no dev). O pacote NÃO embute a fonte
// no módulo (`?raw`): `test:dist` importa o dist no Node puro, onde um `.html` não carrega.
//
// `--verificar` compara o dist existente com o que seria montado.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { documentoMontado } from "../src/patterns/html-frame/kof/quadro.ts";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const KOF_FONTES = join(RAIZ, "src/patterns/html-frame/kof");
const DIST_KOF = join(RAIZ, "dist/kof");

const verificar = process.argv.includes("--verificar");

/** Só os corpos dos `<script>` (nada de HTML): serve para procurar marcas no documento servido. */
function corposDosScripts(html) {
  const corpos = [];
  const abre = /<script\b[^>]*>/gi;
  let achado = abre.exec(html);
  while (achado !== null) {
    const inicio = achado.index + achado[0].length;
    const fim = html.indexOf("</script>", inicio);
    corpos.push(html.slice(inicio, fim));
    abre.lastIndex = fim;
    achado = abre.exec(html);
  }
  return corpos;
}

const fonte = readFileSync(join(RAIZ, "sandbox/kof-sandbox.html"), "utf8");
const documento = await documentoMontado(fonte);

// A ponte apaga todo script cujo texto cita a marca do script do autor. O controlador fala a marca
// fora de string; o comentário antes dele, e o chamador, é que podem cair — e o chamador avisa se o
// controlador sumir. O servido precisa ter os quatro (ponte, módulo, controlador, chamador).
const corpos = corposDosScripts(documento);
if (!corpos.some((corpo) => corpo.includes("function quadroIniciar()"))) {
  throw new Error("o documento servido perdeu o controlador do quadro");
}
if (!corpos.some((corpo) => corpo.includes("quadroIniciar();"))) {
  throw new Error("o documento servido não tem quem chame o controlador");
}
if (!corpos.some((corpo) => corpo.includes("moduloChegou"))) {
  throw new Error("o documento servido não tem a entrega do módulo ao controlador");
}
if (documento.includes("__KOF_SHA256_")) {
  throw new Error("o documento servido saiu com hash pendente no CSP");
}
const ARQUIVOS = [
  [join(KOF_FONTES, "kof-runtime.mjs"), "kof-runtime.mjs"],
  [join(KOF_FONTES, "pacote.json"), "pacote.json"],
  [documento, "kof-sandbox.html"],
];

if (verificar) {
  for (const [conteudo, nome] of ARQUIVOS) {
    if (readFileSync(join(DIST_KOF, nome), "utf8") !== conteudo) {
      throw new Error(`dist/kof/${nome} está defasado do fonte`);
    }
  }
  console.log("ok dist/kof em dia");
  process.exit(0);
}

mkdirSync(DIST_KOF, { recursive: true });
for (const [conteudo, nome] of ARQUIVOS) {
  if (typeof conteudo === "string") writeFileSync(join(DIST_KOF, nome), conteudo);
  else copyFileSync(conteudo, join(DIST_KOF, nome));
}
console.log(`montado dist/kof/ (${ARQUIVOS.map(([, nome]) => nome).join(", ")})`);
