// Monta `dist/kof/` com os arquivos que o app serve (ver docs/kofscript-paginas.md):
//
//   kof-runtime.mjs     — o interpretador oficial gerado por `scripts/kof-runtime.mjs` (cópia pura);
//   pacote.json         — versão + SHA-256 do runtime (o pai busca e confere antes de entregar);
//   kof-sandbox.html    — a fonte do documento do quadro, com os placeholders de hash. Quem embute
//                         o `srcdoc` busca este arquivo na própria origem e troca os hashes
//                         (`src/patterns/html-frame/kof/quadro.ts`), porque o documento tem de sair
//                         com o CSP exato do texto que roda.
//
// O app copia `dist/kof/` para o `dist/kof` (e o `public/kof` no dev). O pacote NÃO embute a fonte
// no módulo (`?raw`): `test:dist` importa o dist no Node puro, onde um `.html` não carrega.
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
  [join(RAIZ, "sandbox/kof-sandbox.html"), "kof-sandbox.html"],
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
