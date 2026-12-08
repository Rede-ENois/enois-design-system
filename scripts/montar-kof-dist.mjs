// Monta `dist/kof/` com os três arquivos que a ORIGEM DE CONTEUDO serve (ver docs/kofscript-paginas.md):
//
//   kof-sandbox.html   — o documento do quadro, com o placeholder `__KOF_SHA256_SCRIPT__` trocado
//                        pelo SHA-256 (base64) do próprio `<script type="module">` inline (é assim
//                        que o CSP `script-src` deixa AQUELE script e só ele rodar);
//   kof-runtime.mjs    — o interpretador oficial gerado por `scripts/kof-runtime.mjs` (cópia pura);
//   pacote.json        — versão + SHA-256 do runtime (o pai baixa e confere antes de entregar).
//
// O build do pacote não pode depender de rede nem do Playground: tudo aqui é cópia de arquivos que
// já estão no repositório. `--verificar` compara o dist existente com o que seria montado.
import { createHash } from "node:crypto";
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const KOF_FONTES = join(RAIZ, "src/patterns/html-frame/kof");
const QUADRO_FONTE = join(RAIZ, "sandbox/kof-sandbox.html");
const DIST_KOF = join(RAIZ, "dist/kof");

/** O texto do `<script type="module">` inline do quadro (único script do documento). */
function scriptInline(html) {
  const inicio = html.indexOf('<script type="module">');
  const fim = html.indexOf("</script>", inicio);
  if (inicio < 0 || fim < 0) throw new Error('kof-sandbox.html sem <script type="module">');
  return html.slice(inicio + '<script type="module">'.length, fim);
}

/** CSP pede SHA-256 em base64 (o `pacote.json` usa hex — cada um no seu formato). */
function sha256Base64(texto) {
  return createHash("sha256").update(texto, "utf8").digest("base64");
}

function quadroPronto() {
  const html = readFileSync(QUADRO_FONTE, "utf8");
  const hash = sha256Base64(scriptInline(html));
  const pronto = html.replace("__KOF_SHA256_SCRIPT__", hash);
  if (!pronto.includes(`'sha256-${hash}'`)) throw new Error("placeholder do hash não aplicado");
  return pronto;
}

const verificar = process.argv.includes("--verificar");

if (verificar) {
  const esperadoQuadro = quadroPronto();
  const atual = readFileSync(join(DIST_KOF, "kof-sandbox.html"), "utf8");
  if (atual !== esperadoQuadro) throw new Error("dist/kof/kof-sandbox.html está defasado do fonte");
  for (const nome of ["kof-runtime.mjs", "pacote.json"]) {
    if (
      readFileSync(join(DIST_KOF, nome), "utf8") !== readFileSync(join(KOF_FONTES, nome), "utf8")
    ) {
      throw new Error(`dist/kof/${nome} está defasado do fonte`);
    }
  }
  console.log("ok dist/kof em dia");
  process.exit(0);
}

mkdirSync(DIST_KOF, { recursive: true });
writeFileSync(join(DIST_KOF, "kof-sandbox.html"), quadroPronto());
copyFileSync(join(KOF_FONTES, "kof-runtime.mjs"), join(DIST_KOF, "kof-runtime.mjs"));
copyFileSync(join(KOF_FONTES, "pacote.json"), join(DIST_KOF, "pacote.json"));
console.log("montado dist/kof/ (quadro, runtime, pacote)");
