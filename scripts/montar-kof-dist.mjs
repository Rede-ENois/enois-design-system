// Monta `dist/kof/` com os três arquivos que a ORIGEM DE CONTEUDO serve (ver docs/kofscript-paginas.md):
//
//   kof-sandbox.html   — o documento do quadro, com os placeholders trocados: `__KOF_SHA256_SCRIPT__`
//                        vira o SHA-256 (base64) do `<script type="module">` inline, e
//                        `__KOF_SHA256_PONTE__` o da ponte classica que vem antes dele (o CSP
//                        `script-src` deixa rodar só os dois, exatamente como estao aqui);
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

/**
 * O texto de um `<script>` inline do quadro, pelo inicio da tag de abertura. O corte acha FACAS: a
 * primeira casa do texto e o `<script` exato — sem isso, a sequencia solta `<script>` (a que a
 * propria sonda da ponte procura) casaria antes e o hash sairia do texto errado.
 */
function scriptInline(html, abertura) {
  const inicio = html.indexOf(abertura);
  const fim = html.indexOf("</script>", inicio + abertura.length);
  if (inicio < 0 || fim < 0) throw new Error(`kof-sandbox.html sem ${abertura}`);
  return html.slice(inicio + abertura.length, fim);
}

/** CSP pede SHA-256 em base64 (o `pacote.json` usa hex — cada um no seu formato). */
function sha256Base64(texto) {
  return createHash("sha256").update(texto, "utf8").digest("base64");
}

function quadroPronto() {
  // FONTE, nunca o dist: o dist ja tem os hashes preenchidos, e o CSP e contado como parte do texto
  // do modulo (o hash do modulo muda quando o hash da ponte muda).
  const html = readFileSync(QUADRO_FONTE, "utf8");
  const hashModulo = sha256Base64(scriptInline(html, '<script type="module">'));
  const hashPonte = sha256Base64(scriptInline(html, "\n    <script>"));
  const pronto = html
    .replace("__KOF_SHA256_PONTE__", hashPonte)
    .replace("__KOF_SHA256_SCRIPT__", hashModulo);
  for (const hash of [hashModulo, hashPonte]) {
    if (!pronto.includes(`'sha256-${hash}'`)) throw new Error("placeholder do hash não aplicado");
  }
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
