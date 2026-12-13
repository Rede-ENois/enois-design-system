// Prova do `ui` num navegador de verdade — o que se roda na mão e se vê na tela.
//
// Serve o `kof/` montado (`kof/kof-sandbox.html`, `kof-runtime.mjs`, `pacote.json`) como o app serve,
// e uma página do pai que embute o quadro com `src` e sandbox (origem opaca). A página de exemplo
// roda dentro do quadro e a prova CLICA nela com o Playwright, como um leitor faria; cada passo
// imprime o que mudou no DOM do quadro.
//
// Uso:
//   node scripts/prova-kof-interativo.mjs [--pagina arquivo.html] [--abrir]
//
// --pagina: um HTML com `<script type="text/kof">` (padrão: o contador da documentação).
// --abrir:  deixa o navegador aberto (e o servidor de pé) até Ctrl+C.
//
// O `playwright-core` não é dependência do DS: vem do `NODE_PATH`, de um `node_modules` local ou
// do `/tmp/pw-run` da máquina (ver `ui-sandbox-browser.test.ts`). Sem ele (ou sem Chromium), a
// prova sai com o aviso e não falha: é ferramenta, não gate.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const KOF = join(RAIZ, "kof");

const args = process.argv.slice(2);
const valor = (nome, padrao = null) => {
  const i = args.indexOf(nome);
  return i >= 0 && args[i + 1] ? args[i + 1] : padrao;
};
const ABRIR = args.includes("--abrir");
const ARQUIVO = valor("--pagina");

const PADRAO = `<!doctype html><html><head><meta charset="utf-8"></head><body>
<button data-kof-id="mais">+1</button>
<span data-kof-id="n" aria-live="polite">0</span>
<script type="text/kof">
main() {
  var total = 0
  ui.onClick("mais", () -> {
    total = total + 1
    ui.setText("n", total)
  })
}
</script></body></html>`;

const pagina = ARQUIVO ? readFileSync(ARQUIVO, "utf8") : PADRAO;

function acharChromium() {
  const doAmbiente = process.env.PLAYWRIGHT_CHROMIUM;
  if (doAmbiente && existsSync(doAmbiente)) return doAmbiente;
  const cache = join(process.env.HOME ?? "", ".cache/ms-playwright");
  if (!existsSync(cache)) return null;
  for (const pasta of readdirSyncOrdenado(cache)) {
    const exe = join(cache, pasta, "chrome-linux", "chrome");
    if (existsSync(exe)) return exe;
  }
  return null;
}

function readdirSyncOrdenado(pasta) {
  return readdirSync(pasta, { withFileTypes: true })
    .map((d) => d.name)
    .filter((n) => n.startsWith("chromium-"))
    .sort()
    .reverse();
}

/** O `playwright-core` de onde ele estiver: `PLAYWRIGHT_CORE`, o `node_modules` do DS, ou `/tmp/pw-run`. */
async function carregarChromium() {
  const alvos = [
    process.env.PLAYWRIGHT_CORE,
    "/tmp/pw-run/node_modules/playwright-core/index.mjs",
  ].filter(Boolean);
  for (const alvo of alvos) {
    try {
      return alvo.endsWith("/")
        ? await import(alvo).then((m) => m.default ?? m)
        : await import(pathToFileURL(alvo).href);
    } catch {
      // tenta o próximo
    }
  }
  return null;
}

const navegador = acharChromium();
if (!navegador) {
  console.log(
    "sem Chromium do Playwright: nada a provar aqui (ver o caminho em ui-sandbox-browser.test.ts)",
  );
  process.exit(0);
}
const lib = await carregarChromium();
if (!lib) {
  console.log("sem playwright-core: rode `npm i playwright-core` (ou aponte PLAYWRIGHT_CORE)");
  process.exit(0);
}

const TIPOS = {
  ".html": "text/html; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json",
};

const servidor = createServer((req, res) => {
  const url = new URL(req.url ?? "/", "http://x");
  if (url.pathname === "/pai") {
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    res.end(pai(pagina));
    return;
  }
  if (url.pathname.startsWith("/kof/")) {
    try {
      const conteudo = readFileSync(join(KOF, url.pathname.slice(5)), "utf8");
      res.writeHead(200, { "content-type": TIPOS[extname(url.pathname)] ?? "text/plain" });
      res.end(conteudo);
    } catch {
      res.writeHead(404);
      res.end();
    }
    return;
  }
  res.writeHead(404);
  res.end();
});

function pai(html) {
  const b64 = Buffer.from(html, "utf8").toString("base64");
  return `<!doctype html><html><head><meta charset="utf-8"><title>prova do ui</title></head><body>
<iframe id="f" sandbox="allow-scripts allow-forms" src="/kof/kof-sandbox.html" style="width:700px;height:420px;border:1px solid #ccc"></iframe>
<script type="module">
const HTML = new TextDecoder().decode(Uint8Array.from(atob("${b64}"), (c) => c.charCodeAt(0)));
const f = document.getElementById("f");
let token = null;
window.addEventListener("message", async (ev) => {
  if (ev.source !== f.contentWindow) return;
  const d = ev.data || {};
  if (token === null && d.tipo === "KOF_QUADRO_PRONTO" && d.chave) {
    token = "kof-" + crypto.randomUUID();
    f.contentWindow.postMessage({ protocolo: 1, tipo: "KOF_INICIAR", token, html: HTML, tetoDePassos: 400000 }, "*");
    const rt = await (await fetch("/kof/kof-runtime.mjs")).text();
    const pk = await (await fetch("/kof/pacote.json")).json();
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(rt));
    const sha = [].map.call(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
    window.__shaOk = sha === pk.sha256Runtime;
    f.contentWindow.postMessage({ protocolo: 1, tipo: "KOF_RUNTIME", token, runtime: { texto: rt, sha256: sha, versao: pk.versao } }, "*");
    return;
  }
  if (d.tipo === "KOF_FIM") window.__fim = true;
});
</script></body></html>`;
}

await new Promise((ok) => servidor.listen(0, "127.0.0.1", ok));
const porta = servidor.address().port;
const browser = await lib.chromium.launch({ executablePath: navegador, args: ["--no-sandbox"] });
const page = await (await browser.newContext({ viewport: { width: 900, height: 700 } })).newPage();
page.on("pageerror", (e) => console.log("erro na página do pai:", e.message));
await page.goto(`http://127.0.0.1:${porta}/pai`);
for (let i = 0; i < 100; i++) {
  if (await page.evaluate(() => window.__fim === true).catch(() => false)) break;
  await page.waitForTimeout(100);
}
const quadro = page.frames().find((f) => f.url().includes("/kof/kof-sandbox"));
if (!quadro) {
  console.log("o quadro não apareceu");
  process.exit(1);
}

const ler = (id) =>
  quadro.evaluate((i) => {
    const no = Array.from(document.querySelectorAll("[data-kof-id]")).find(
      (n) => n.getAttribute("data-kof-id") === i,
    );
    if (!no) return null;
    return no.value !== undefined ? no.value : no.textContent;
  }, id);
const visivel = (id) =>
  quadro.evaluate((i) => {
    const no = Array.from(document.querySelectorAll("[data-kof-id]")).find(
      (n) => n.getAttribute("data-kof-id") === i,
    );
    return no ? getComputedStyle(no).display !== "none" && !no.hasAttribute("hidden") : null;
  }, id);

console.log("sha-256 do runtime confere:", await page.evaluate(() => window.__shaOk));
// Origem opaca: o próprio `location.origin` não é legível de dentro (e `event.origin` do quadro é "null").
console.log(
  "origem do quadro:",
  await quadro.evaluate(() => {
    try {
      return location.origin;
    } catch {
      return "opaca";
    }
  }),
);

// A prova atua: clica em cada `button` e lê o que mudou; onde há `input`/`select`, digita e escolhe.
// É o caminho de um leitor, e o estado de todos os elementos é lido de novo depois de cada gesto.
const ids = await quadro.evaluate(() =>
  Array.from(document.querySelectorAll("[data-kof-id]")).map((n) => n.getAttribute("data-kof-id")),
);
async function estado() {
  const atual = {};
  for (const id of ids) {
    const v = await ler(id);
    if (v !== null) atual[id] = v;
  }
  return atual;
}
async function anotar(gesto) {
  await page.waitForTimeout(150);
  console.log(`${gesto} →`, JSON.stringify(await estado()));
}

console.log("estado inicial:", JSON.stringify(await estado()));
const botoes = await quadro.evaluate(() =>
  Array.from(document.querySelectorAll("button[data-kof-id]")).map((n) =>
    n.getAttribute("data-kof-id"),
  ),
);
for (const id of botoes) {
  await quadro.locator(`button[data-kof-id="${id}"]`).click();
  await anotar(`clique em ${id}`);
}
for (const campo of await quadro.evaluate(() =>
  Array.from(document.querySelectorAll("input[data-kof-id]")).map((n) =>
    n.getAttribute("data-kof-id"),
  ),
)) {
  // Teclado de verdade: o `input` sai com a tecla, e é o caminho do leitor.
  await quadro.locator(`input[data-kof-id="${campo}"]`).click();
  await page.keyboard.type("Maria");
  await anotar(`digitação em ${campo}`);
}
for (const lista of await quadro.evaluate(() =>
  Array.from(document.querySelectorAll("select[data-kof-id]")).map((n) =>
    n.getAttribute("data-kof-id"),
  ),
)) {
  await quadro.locator(`select[data-kof-id="${lista}"]`).selectOption("g");
  await anotar(`escolha em ${lista}`);
}
const saida = await quadro.evaluate(() => document.getElementById("saida")?.textContent ?? "");
if (saida) console.log("saída do quadro:", JSON.stringify(saida));

if (ABRIR) {
  console.log(`aberto em http://127.0.0.1:${porta}/pai — Ctrl+C para sair`);
  await new Promise(() => {});
} else {
  await browser.close();
  servidor.close();
}
