// Monta `kof/`, na raiz do pacote, com os arquivos que a app serve (ver docs/kofscript-paginas.md):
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
// O app precisa destes três arquivos como estáticos da própria origem, e a forma de chegar lá já
// falhou duas vezes: `cp -R dist/kof/. public/kof/` depois do `vite build` (o Vite já tinha lido o
// `public/`: `/kof/pacote.json` virava o caminho do arquivo) e `kof-dist --destino <publicDir>`
// (o arquivo do pacote, `node_modules/@rede-enois/design-system/kof`, onde o `verifyDependencies`
// o apaga no `vite build`, e o destino `dist/kof` que o Vite pula em silêncio). Agora é UMA pasta,
// levada inteira, e é este build que a monta. O pacote NÃO embute a fonte no módulo (`?raw`):
// `test:dist` importa o dist no Node puro, onde um `.html` não carrega.
//
// `--verificar` compara a pasta com o que seria montado.
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { documentoMontado } from "../src/patterns/html-frame/kof/quadro.ts";

import { PASTA_KOF, arquivosDoKof } from "./kof-dist.mjs";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const PASTAS = [join(RAIZ, PASTA_KOF), join(RAIZ, "dist", PASTA_KOF)];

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

const packageJson = JSON.parse(readFileSync(join(RAIZ, "package.json"), "utf8"));
if (!packageJson.files?.includes(PASTA_KOF)) {
  throw new Error(
    `o \`files\` do package.json não inclui "${PASTA_KOF}": o tarball sairia sem os estáticos do quadro`,
  );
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
const ARQUIVOS = arquivosDoKof(documento);

// Um caminho (absoluto, como `arquivosDoKof` devolve para os dois estáticos) ou o documento já montado.
const ehCaminho = (conteudo) => conteudo.startsWith("/");

function escrever(conteudo, destino) {
  if (ehCaminho(conteudo)) copyFileSync(conteudo, destino);
  else writeFileSync(destino, conteudo);
}

if (verificar) {
  for (const pasta of PASTAS) {
    for (const [conteudo, nome] of ARQUIVOS) {
      const esperado = ehCaminho(conteudo) ? readFileSync(conteudo, "utf8") : conteudo;
      const relativo = pasta.slice(RAIZ.length + 1);
      let atual;
      try {
        atual = readFileSync(join(pasta, nome), "utf8");
      } catch {
        throw new Error(`${relativo}${nome} não existe: rode o build`);
      }
      if (atual !== esperado) throw new Error(`${relativo}${nome} está defasado do fonte`);
    }
  }
  console.log(`ok ${PASTA_KOF}/ em dia`);
  process.exit(0);
}

for (const pasta of PASTAS) {
  // Do zero: o `tsc` gera os `.js` dos `kof/*.ts` neste mesmo `dist/kof`, e nada além dos três sai no app.
  rmSync(pasta, { recursive: true, force: true });
  mkdirSync(pasta, { recursive: true });
  for (const [conteudo, nome] of ARQUIVOS) escrever(conteudo, join(pasta, nome));
  const faltando = ARQUIVOS.map(([, nome]) => nome).filter(
    (nome) => !existsSync(join(pasta, nome)),
  );
  if (faltando.length) throw new Error(`montado sem ${faltando.join(", ")}: ${pasta}`);
}
console.log(`montado ${PASTA_KOF}/ (${ARQUIVOS.map(([, nome]) => nome).join(", ")})`);
