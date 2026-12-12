// @vitest-environment node
import { execSync } from "node:child_process";
import { createServer, type Server } from "node:http";
import { existsSync, readFileSync } from "node:fs";
import { extname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
// A tipagem do Playwright só existe onde o pacote está instalado (não é dependência do DS): sem ela,
// a página da prova fica `unknown` e o `tsc` acusa só o que ler DELA.
import { describe, expect, it } from "vitest";

import type { ProvaSandboxChromium } from "../../../types/patterns/prova-sandbox-chromium";

/**
 * O quadro de verdade, num navegador de verdade: o documento montado pelo build (`kof/`), com a CSP
 * dele, dentro do iframe `sandbox="allow-scripts allow-forms"` (origem opaca, sem
 * `allow-same-origin`; `allow-forms` só deixa o evento `submit` nascer — a CSP `form-action 'none'`
 * barra a navegação), e o
 * filho do CSP como o app serve. A página do post vem pelo `postMessage`, como na vida real; os
 * cliques e a digitação são do Playwright, e as asserções leem só o DOM do QUADRO (o pai nunca lê
 * nada de dentro: a origem é opaca).
 *
 * Onde ele pula: sem um navegador do Playwright disponível (o Chromium do cache da máquina, ou
 * `PLAYWRIGHT_CHROMIUM`). No CI da org ele não roda ainda — a prova que sempre roda é o jsdom
 * (`ui-runtime.test.ts`); este é a rede do isolamento e do DOM real.
 */

const RAIZ = resolve(process.cwd());
const KOF = join(RAIZ, "kof");

function acharChromium(): string | null {
  const doAmbiente = process.env.PLAYWRIGHT_CHROMIUM;
  if (doAmbiente && existsSync(doAmbiente)) return doAmbiente;
  const cache = join(process.env.HOME ?? "", ".cache/ms-playwright");
  if (existsSync(cache)) {
    const pastas = execSync("ls -1 " + cache).toString().split("\n");
    for (const pasta of pastas.sort().reverse()) {
      if (!pasta.startsWith("chromium-")) continue;
      const executavel = join(cache, pasta, "chrome-linux", "chrome");
      if (existsSync(executavel)) return executavel;
    }
  }
  return null;
}

/**
 * O `playwright-core` não é dependência do DS: vem de um `install` local ou do `/tmp/pw-run` da
 * máquina. O caminho é uma string em variável, e o que volta fica fora da tipagem — o tipo do
 * pacote não está aqui, e o teste não deixa o `tsc` depender dele.
 */
async function carregarChromium(): Promise<unknown> {
  const desafio = "playwright-core";
  try {
    return await import(/* @vite-ignore */ desafio);
  } catch {
    const local = pathToFileURL("/tmp/pw-run/node_modules/playwright-core/index.mjs").href;
    try {
      return await import(/* @vite-ignore */ local);
    } catch {
      return null;
    }
  }
}


const executavel = acharChromium();
const chromiumLib = executavel ? await carregarChromium() : null;
const TIPOS: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json",
};

const PAGINA = `<!doctype html><html><head><meta charset="utf-8">
<style>
  #painel { display: none }
  .destaque { background: #ffe9a8 }
</style></head><body>
<div id="app" data-kof-id="app">
  <button data-kof-id="mais">+1</button><span data-kof-id="contador">0</span>
  <button data-kof-id="abre">Abrir</button>
  <div id="painel" data-kof-id="painel" data-kof-grupo="acordeao"><p>Conteúdo</p></div>
  <input data-kof-id="nome" type="text">
  <span data-kof-id="eco"></span><span data-kof-id="tecla"></span>
  <form data-kof-id="form">
    <input data-kof-id="email" type="email">
    <button data-kof-id="enviar" type="submit">Enviar</button>
  </form>
  <span data-kof-id="aviso"></span>
  <button data-kof-id="destaque">Destacar</button>
  <span data-kof-id="aria" role="status">pronto</span>
  <span data-kof-id="evento"></span>
</div>
<script type="text/kof">
main() {
  var total = 0

  ui.onClick("mais", () -> {
    total = total + 1
    ui.setText("contador", total)
  })
  ui.onClick("abre", () -> {
    if (ui.isVisible("painel")) { ui.hide("painel") } else { ui.show("painel") }
  })
  ui.onInput("nome", () -> {
    ui.setText("eco", "olá, " + ui.getValue("nome"))
    ui.setText("tecla", ui.atual().chave)
  })
  ui.onClick("destaque", () -> {
    ui.toggleClass("app", "destaque")
    ui.setAttribute("aria", "aria-live", "polite")
    ui.setText("evento", ui.atual().id)
  })
  ui.onSubmit("form", () -> {
    if (ui.getValue("email") == "") {
      ui.setText("aviso", "informe o e-mail")
    } else {
      ui.setText("aviso", "ok: " + ui.getValue("email"))
    }
  })
}
</script>
</body></html>`;

/** A página do pai: embutiu o quadro, entregou o runtime conferido e a página, e anota o protocolo. */
function paiCom(_html: string, versao: number): string {
  const b64 = Buffer.from(_html, "utf8").toString("base64");
  return `<!doctype html><html><head><meta charset="utf-8"><title>pai</title></head><body>
<iframe id="f" sandbox="allow-scripts allow-forms" src="/kof/kof-sandbox.html" style="width:700px;height:420px;border:0"></iframe>
<script type="module">
const HTML = new TextDecoder().decode(Uint8Array.from(atob("${b64}"), (c) => c.charCodeAt(0)));
const f = document.getElementById("f");
const evento = window.__evento = { fila: [] };
const prontos = {};
let token = null;
window.__log = [];
window.addEventListener("message", async (ev) => {
  if (ev.source !== f.contentWindow) return;
  const d = ev.data || {};
  window.__log.push(d.tipo);
  if (token === null && d.tipo === "KOF_QUADRO_PRONTO" && d.chave) {
    token = "kof-" + crypto.randomUUID();
    f.contentWindow.postMessage({ protocolo: 1, tipo: "KOF_INICIAR", token, html: HTML, tetoDePassos: 400000 }, "*");
    const rt = await (await fetch("/kof/kof-runtime.mjs", { cache: "no-store" })).text();
    const pk = await (await fetch("/kof/pacote.json", { cache: "no-store" })).json();
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(rt));
    const sha = [].map.call(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
    window.__shaOk = sha === pk.sha256Runtime;
    f.contentWindow.postMessage({ protocolo: 1, tipo: "KOF_RUNTIME", token, runtime: { texto: rt, sha256: sha, versao: pk.versao } }, "*");
    return;
  }
  if (d.tipo === "KOF_FIM") window.__fim = true;
});
window.__fim = false;
</script></body></html>`;
}

let servidor: Server;
let porta = 0;

async function subirServidor() {
  if (servidor) return;
  servidor = createServer((req, res) => {
    const url = new URL(req.url ?? "/", "http://x");
    // Uma cópia do documento por versão: o quadro não muda no meio da conversa.
    const sandbox = url.pathname === "/kof/kof-sandbox.html" && url.search !== "";
    if (url.pathname === "/pai") {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      res.end(paiCom(paginas.get(url.searchParams.get("v") ?? "1") ?? PAGINA, 0));
      return;
    }
    if (url.pathname === "/kof/kof-sandbox.html") {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      res.end(readFileSync(join(KOF, "kof-sandbox.html")));
      return;
    }
    if (url.pathname.startsWith("/kof/")) {
      try {
        const texto = readFileSync(join(KOF, url.pathname.slice(5)), "utf8");
        res.writeHead(200, { "content-type": TIPOS[extname(url.pathname)] ?? "text/plain" });
        res.end(texto);
      } catch {
        res.writeHead(404);
        res.end();
      }
      return;
    }
    res.writeHead(404);
    res.end();
  });
  await new Promise<void>((ok) => servidor.listen(0, "127.0.0.1", ok));
  porta = (servidor.address() as { port: number }).port;
}

/** As páginas por versão: cada `abrir` registra a dele, e cada iframe recebe a sua. */
const paginas = new Map<string, string>();

async function abrir(pagina: string, versao = 1) {
  await subirServidor();
  const chave = String(versao);
  paginas.set(chave, pagina);
  const { chromium } = chromiumLib as ProvaSandboxChromium;
  const navegador = await chromium.launch({ executablePath: executavel!, args: ["--no-sandbox"] });
  const contexto = await navegador.newContext({ viewport: { width: 900, height: 700 } });
  const page = await contexto.newPage();
  const erros: string[] = [];
  page.on("pageerror", (e: Error) => erros.push(e.message));
  await page.goto(`http://127.0.0.1:${porta}/pai?v=${chave}`);
  for (let i = 0; i < 100; i++) {
    if (
      await page
        .evaluate(() => (window as { __fim?: boolean }).__fim === true)
        .catch(() => false)
    )
      break;
    await page.waitForTimeout(100);
  }
  // A carga do pai e a montagem do programa no quadro são duas coisas: sem o `KOF_FIM`, o quadro
  // ainda não desenhou (e o clique não acharia o elemento). Espera real, com teto.
  const quadro = () =>
    page.frames().find((f: { url(): string }) => f.url().includes("/kof/kof-sandbox"));
  for (let i = 0; i < 400; i++) {
    if ((await quadro()) && (await page.evaluate(() => (window as { __fim?: boolean }).__fim === true))) break;
    await page.waitForTimeout(50);
  }
  const frame = quadro();
  if (!frame) throw new Error("o quadro não apareceu");
  const quadr = frame;
  return {
    page,
    frame: quadr,
    erros,
    async fechar() {
      await navegador.close();
    },
    texto: (id: string) =>
      quadr.evaluate(
        (i: string) =>
          Array.from(document.querySelectorAll("[data-kof-id]")).find(
            (no) => no.getAttribute("data-kof-id") === i,
          )?.textContent ?? null,
        id,
      ),
    async esperarTexto(id: string, esperado: string) {
      for (let i = 0; i < 100; i++) {
        if ((await this.texto(id)) === esperado) return;
        await page.waitForTimeout(50);
      }
    },
    // O programa só é montado depois que o documento do quadro carrega: o primeiro texto é um
    // render depois do `goto` do pai.
    async esperarAlgumTexto(id: string) {
      for (let i = 0; i < 100; i++) {
        if ((await this.texto(id)) !== null) return;
        await page.waitForTimeout(50);
      }
    },
    visivel: (id: string) =>
      quadr.evaluate(
        (i: string) =>
          getComputedStyle(
            Array.from(document.querySelectorAll("[data-kof-id]")).find(
              (no) => no.getAttribute("data-kof-id") === i,
            ) ?? document.body,
          ).display !== "none",
        id,
      ),
  };
}

const pronto = chromiumLib !== null;

describe.skipIf(!pronto)("o quadro no navegador real (CSP + iframe opaco)", () => {
  it("funcional: contador, acordeão, entrada, formulário, classe e aria", async () => {
    const q = await abrir(PAGINA);
    try {
      expect(await q.page.evaluate(() => (window as { __shaOk?: boolean }).__shaOk)).toBe(true);
      await q.esperarAlgumTexto("contador");
      expect(await q.texto("contador")).toBe("0");
      await q.frame.locator('[data-kof-id="mais"]').click();
      await q.frame.locator('[data-kof-id="mais"]').click();
      await q.frame.locator('[data-kof-id="mais"]').click();
      await q.esperarTexto("contador", "3");
      expect(await q.texto("contador")).toBe("3");

      expect(await q.visivel("painel")).toBe(false);
      await q.frame.locator('[data-kof-id="abre"]').click();
      for (let i = 0; i < 100 && !(await q.visivel("painel")); i++) await q.page.waitForTimeout(50);
      expect(await q.visivel("painel")).toBe(true);
      await q.frame.locator('[data-kof-id="abre"]').click();
      for (let i = 0; i < 100 && (await q.visivel("painel")); i++) await q.page.waitForTimeout(50);
      expect(await q.visivel("painel")).toBe(false);

      await q.frame.locator('[data-kof-id="nome"]').fill("Maria");
      await q.esperarTexto("eco", "olá, Maria");
      expect(await q.texto("eco")).toBe("olá, Maria");

      await q.frame.locator('[data-kof-id="enviar"]').click();
      await q.esperarTexto("aviso", "informe o e-mail");
      expect(await q.texto("aviso")).toBe("informe o e-mail");
      await q.frame.locator('[data-kof-id="email"]').fill("a@b.co");
      await q.frame.locator('[data-kof-id="enviar"]').click();
      await q.esperarTexto("aviso", "ok: a@b.co");
      expect(await q.texto("aviso")).toBe("ok: a@b.co");
      // O envio do formulário nunca navega: a página do pai continua nela mesma.
      expect(q.page.url()).toContain("/pai");

      await q.frame.locator('[data-kof-id="destaque"]').click();
      await q.esperarTexto("evento", "destaque");
      expect(await q.frame.evaluate(() => document.getElementById("app")?.className)).toBe("destaque");
      expect(await q.frame.evaluate(() => document.querySelector('[data-kof-id="aria"]')?.getAttribute("aria-live"))).toBe("polite");
      expect(await q.texto("evento")).toBe("destaque");
      expect(await q.frame.evaluate(() => document.getElementById("saida")?.textContent ?? "")).toBe("");
    } finally {
      await q.fechar();
    }
  }, 60_000);

  it("segurança: rede e execução do autor barradas pelo CSP; storage e o pai, pelo sandbox", async () => {
    const ataques = `<!doctype html><html><body>
<div data-kof-id="a">A</div><span data-kof-id="saida"></span>
<img data-kof-id="imagem" src="proibida.png" alt="">
<form data-kof-id="form" action="https://exemplo.invalido/"><input data-kof-id="campo" type="text"><button data-kof-id="enviar" type="submit">Enviar</button></form>
<script type="text/kof">
main() {
  ui.onClick("a", () -> { ui.setText("saida", "clique|") })
  ui.onSubmit("form", () -> { ui.setText("saida", "enviou|") })
}
</script>
<script>
// Script CLÁSSICO do autor (não é text/kof): o interpretador não o lê, e o quadro não o executa.
window.top.__atacou = true;
</script>
</body></html>`;
    const q = await abrir(ataques);
    // O pedido de rede e o de navegação que o CSP precisa barrar: intercepta o que SAIR do
    // navegador, para provar que nada saiu (a CSP barra antes de chegar à rede).
    const pedidos: string[] = [];
    q.page.on("request", (pedido: { url(): string }) => pedidos.push(pedido.url()));
    try {
      await q.frame.locator('[data-kof-id="a"]').click();
      await q.esperarTexto("saida", "clique|");
      expect(await q.texto("saida")).toBe("clique|");
      // O script clássico do autor nunca rodou, e ele não alcança o pai.
      expect(await q.page.evaluate(() => (window as { __atacou?: boolean }).__atacou)).toBeUndefined();
      expect(await q.frame.evaluate(() => window.top === window)).toBe(false);
      // A imagem do autor não carrega (o CSP não libera a origem da página do pai).
      await q.page.waitForTimeout(300);
      expect(await q.frame.evaluate(() => (document.querySelector("img") as HTMLImageElement).naturalWidth)).toBe(0);
      // O formulário do autor não navega (form-action 'none'): o envio fica na página.
      await q.frame.locator('[data-kof-id="enviar"]').click();
      // O Quadro recebeu o `submit` mesmo com `action` apontando para fora...
      await q.esperarTexto("saida", "enviou|");
      expect(await q.texto("saida")).toBe("enviou|");
      // ...e nada navegou: o pai e o quadro continuam onde estavam.
      await q.page.waitForTimeout(300);
      expect(q.page.url()).toContain("/pai");
      expect(q.frame.url()).toContain("/kof/kof-sandbox");
      expect(pedidos.filter((u) => u.includes("exemplo.invalido"))).toEqual([]);
    } finally {
      await q.fechar();
    }
  }, 60_000);

  it("resiliência: erro no retorno sai na saída do quadro, e o quadro segue vivo", async () => {
    const quebra = `<!doctype html><html><body><div data-kof-id="a">A</div><div data-kof-id="b">B</div>
<script type="text/kof">
main() {
  ui.onClick("a", () -> { ui.setText("naoExiste", "x") })
  ui.onClick("b", () -> { ui.setText("b", "vivo") })
}
</script></body></html>`;
    const q = await abrir(quebra);
    try {
      // O clique só vale depois que o adaptador `ui` está de pé: o programa é montado depois do
      // documento do quadro, e o primeiro `main()` desenha o selo na `#saida`. A espera é real, com
      // teto, e o `click` fica no laço — o clique cai no quadro assim que ele está pronto.
      for (let i = 0; i < 400; i++) {
        await q.frame.locator('[data-kof-id="a"]').click();
        await q.page.waitForTimeout(50);
        const saida = await q.frame.evaluate(
          () => document.getElementById("saida")?.textContent ?? "",
        );
        if (saida.includes("UI004")) break;
      }
      expect(await q.frame.evaluate(() => document.getElementById("saida")?.textContent ?? "")).toContain("UI004");
      await q.frame.locator('[data-kof-id="b"]').click();
      await q.esperarTexto("b", "vivo");
      expect(await q.texto("b")).toBe("vivo");
    } finally {
      await q.fechar();
    }
  }, 60_000);
});