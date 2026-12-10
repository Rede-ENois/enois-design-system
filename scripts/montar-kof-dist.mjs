// Monta `dist/kof/` com os dois arquivos que o app serve na própria origem
// (ver docs/kofscript-paginas.md):
//
//   kof-runtime.mjs    — o interpretador oficial gerado por `scripts/kof-runtime.mjs` (cópia pura);
//   pacote.json        — versão + SHA-256 do runtime (o pai busca e confere antes de entregar).
//
// O app copia estes dois para a própria raiz pública (`/kof/…`) — dado de build do pacote, não um
// export. O documento do quadro NÃO é servido: o componente monta o texto (`quadro.ts`) a partir de
// `sandbox/kof-sandbox.html` e o app o entrega pelo `srcdoc` do iframe.
//
// `--verificar` compara o dist existente com o que seria montado.
import { copyFileSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const KOF_FONTES = join(RAIZ, "src/patterns/html-frame/kof");
const DIST_KOF = join(RAIZ, "dist/kof");

const ARQUIVOS = [
  [join(KOF_FONTES, "kof-runtime.mjs"), "kof-runtime.mjs"],
  [join(KOF_FONTES, "pacote.json"), "pacote.json"],
];

const verificar = process.argv.includes("--verificar");

if (verificar) {
  for (const [origem, nome] of ARQUIVOS) {
    if (readFileSync(join(DIST_KOF, nome), "utf8") !== readFileSync(origem, "utf8")) {
      throw new Error(`dist/kof/${nome} está defasado do fonte`);
    }
  }
  console.log("ok dist/kof em dia");
  process.exit(0);
}

mkdirSync(DIST_KOF, { recursive: true });
for (const [origem, nome] of ARQUIVOS) copyFileSync(origem, join(DIST_KOF, nome));
console.log(`montado dist/kof/ (${ARQUIVOS.map(([, nome]) => nome).join(", ")})`);
