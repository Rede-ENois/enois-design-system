// @vitest-environment jsdom
import { act } from "react";

import { webcrypto } from "node:crypto";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import fonteQuadro from "../../../../sandbox/kof-sandbox.html?raw";
import type { OrigemKof } from "../../../types/patterns/kof-origem.js";

import { KofHtmlFrame } from "./kof-html-frame.js";
import { extrairScriptsKof } from "./leitura.js";
import { LIMITES_KOF, PROTOCOLO_KOF, sha256Hex } from "./protocolo.js";

// jsdom traz `crypto` sem `subtle` (o quadro usa SHA-256); o webcrypto do node cobre os dois.
if (!globalThis.crypto?.subtle) {
  Object.defineProperty(globalThis, "crypto", { value: webcrypto, configurable: true });
}

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const ORIGEM: OrigemKof = {
  origem: "https://app.test",
  caminhoRuntime: "/kof/kof-runtime.mjs",
  caminhoPacote: "/kof/pacote.json",
};
const HTML = '<p>oi</p>\n<script type="text/kof">main() { println("a") }</script>';

const container = document.createElement("div");
document.body.append(container);
const root = createRoot(container);

afterEach(() => act(() => root.render(null)));

const TEXTO_RUNTIME = "export const VERSAO = '0.8.1'; // runtime de mentirinha";
// O documento do quadro vem da própria origem (o build copia a fonte para `public/kof/`): o teste
// serve a fonte de verdade, que sai com os hashes do CSP trocados no pai.
// `import.meta.url` no jsdom não é `file:`: a fonte entra pelo `?raw` (o bundler do vitest resolve).
const FONTE_QUADRO = fonteQuadro;
const buscarFake = async (url: string) => {
  if (url.endsWith("kof-sandbox.html")) return FONTE_QUADRO;
  if (url === "kof-sandbox.html") return FONTE_QUADRO;
  if (url.endsWith("pacote.json")) {
    return JSON.stringify({ versao: "0.8.1", sha256Runtime: await sha256Hex(TEXTO_RUNTIME) });
  }
  return TEXTO_RUNTIME;
};

let origemFixa: OrigemKof | null = null;
const montagens: { atual?: { posts: Array<Record<string, unknown>> } } = {};
let montagemAtual: HTMLIFrameElement | null = null;

async function montar(props: Partial<Parameters<typeof KofHtmlFrame>[0]> = {}) {
  // Assíncrono: a montagem anterior pode ter uma busca do documento em voo, e um render síncrono
  // no meio dela perderia estas props.
  await act(async () =>
    root.render(
      <KofHtmlFrame
        html={HTML}
        origem={ORIGEM}
        title="Pagina"
        buscar={buscarFake}
        tetoDePassos={LIMITES_KOF.passosPorScript}
        {...props}
      />,
    ),
  );
  // O documento chega por busca: espera o `srcdoc` montar de verdade (o iframe existe antes dele).
  // O render seguinte tem de começar com o quadro da busca anterior já no documento (o iframe
  // existe antes do `srcdoc`; a asserção é que espera). Sem script Kof não há quadro a esperar.
  if (extrairScriptsKof(props.html ?? HTML).length > 0) {
    await expect.poll(() => container.querySelector("iframe")?.hasAttribute("srcdoc")).toBe(true);
  }
  // Leva o que a busca disparou para dentro do `act`: um render seguinte não pode cair no meio.
  await act(async () => new Promise((r) => setTimeout(r, 0)));
  const iframe = container.querySelector("iframe");
  if (!iframe)
    return {
      iframe: null as unknown as HTMLIFrameElement,
      posts: [],
      destinos: [],
      receber: async () => {},
    };
  const posts: Array<Record<string, unknown>> = [];
  // O destino de cada envio: com origem opaca não há origem de confiança para fixar.
  const destinos: Array<string | undefined> = [];
  const janelaQuadro = iframe.contentWindow as
    (Window & { postMessage(m: unknown, t?: string): void }) | null;
  janelaQuadro!.postMessage = (mensagem: unknown, alvo?: string) => {
    posts.push(mensagem as Record<string, unknown>);
    destinos.push(alvo);
  };
  // O `window` do teste é o mesmo da página inteira: um handler que ficou de uma montagem anterior
  // (ou que este React ainda não desmontou) não pode responder pelo quadro da montagem de agora.
  if (!origemFixa) {
    origemFixa = ORIGEM;
    const despachar = window.dispatchEvent.bind(window);
    window.dispatchEvent = (evento: Event) => {
      if (evento instanceof MessageEvent && evento.source instanceof Window) {
        if (evento.source !== montagemAtual?.contentWindow) return true;
        Object.defineProperty(evento, "origin", { value: "null", configurable: true });
      }
      return despachar(evento);
    };
  }
  // O host escuta o window DELE; o evento sintético entra por aqui com o source do quadro. Só o
  // quadro da montagem de agora é fonte válida — o `window` do teste é um só para todas as montagens.
  const receber = async (dados: unknown, origem = "null") => {
    await act(async () => {
      montagemAtual = iframe;
      // Só a origem "null" é normalizada (quadro sem sandbox em jsdom); qualquer outra origem entra
      // como veio, para o filtro de origem do componente poder ser testado.
      const evento =
        origem === "null"
          ? new MessageEvent("message", {
              data: dados,
              origin: origem,
              source: janelaQuadro as unknown as Window,
            })
          : new MessageEvent("message", { data: dados });
      if (origem !== "null") {
        Object.defineProperty(evento, "origin", { value: origem, enumerable: true });
        Object.defineProperty(evento, "source", {
          value: janelaQuadro as unknown as Window,
          enumerable: true,
        });
      }
      window.dispatchEvent(evento);
      await new Promise((r) => setTimeout(r, 0));
    });
  };
  const montagem = { iframe, posts, destinos, receber };
  montagens.atual = montagem;
  return montagem;
}

/**
 * Abre a conversa como no navegador (anuncio sem token) e devolve o token que o PAI escolheu. O
 * anúncio é entregue até o primeiro que o quadro da montagem de agora aceitar — o `window` do teste
 * é um só, e um handler de montagem anterior pode consumir um "primeiro" anúncio.
 */
const abrirConversa = async (receber: (dados: unknown, origem?: string) => Promise<void>) => {
  for (let tentativa = 0; tentativa < 4; tentativa++) {
    await receber(anuncio());
    const posts = (montagens.atual?.posts ?? []) as Array<Record<string, unknown>>;
    const token = posts.find((p) => p.tipo === "KOF_INICIAR")?.token;
    if (typeof token === "string") return token;
  }
  throw new Error("o quadro não abriu a conversa");
};

const anuncio = (token: string | null = null) => ({
  protocolo: PROTOCOLO_KOF,
  tipo: "KOF_QUADRO_PRONTO",
  token,
});

/**
 * A entrega do interpretador é assíncrona: segura o teste até os DOIS envios de `abrirConversa`
 * saírem (senão um deles "chega" depois do `posts.length = 0` dos testes de "nada mais sai").
 */
const esperarRuntime = (posts: Array<Record<string, unknown>>) =>
  vi.waitFor(() => expect(posts.map((p) => p.tipo)).toEqual(["KOF_RUNTIME", "KOF_INICIAR"]));

describe("KofHtmlFrame", () => {
  it("sem scripts Kof não monta quadro", async () => {
    // Sem script Kof nada roda: nenhum iframe e nenhuma busca do documento (o `montar` não espera).
    const { iframe } = await montar({ html: "<p>so html</p>" });
    expect(iframe).toBeNull();
  });

  it("sem origem configurada o quadro monta com os caminhos da própria app", async () => {
    const { iframe } = await montar({ origem: { ...ORIGEM, origem: "" } });
    expect(iframe.getAttribute("sandbox")).not.toContain("allow-same-origin");
  });

  it("o quadro é isolado: documento por srcdoc, sandbox SEM allow-same-origin, no-referrer", async () => {
    const { iframe } = await montar();
    // O documento vem do pacote (srcdoc), não de uma origem de conteúdo: nada de `src`.
    expect(iframe.hasAttribute("src")).toBe(false);
    const doc = iframe.getAttribute("srcdoc") ?? "";
    expect(doc).toContain("KofScript");
    expect(doc).toContain("frame-ancestors 'self'");
    expect(doc).not.toContain("__KOF_SHA256_");
    expect(doc).toContain('<base target="_blank" />');
    expect(iframe.getAttribute("sandbox")).toBe(
      "allow-scripts allow-popups allow-popups-to-escape-sandbox",
    );
    expect(iframe.getAttribute("sandbox")).not.toContain("allow-same-origin");
    expect(iframe.getAttribute("referrerpolicy")).toBe("no-referrer");
  });

  it("pede o anúncio no load do quadro (o anúncio da ponte pode ter chegado antes)", async () => {
    const { iframe, posts } = await montar();
    await act(async () => {
      iframe.dispatchEvent(new Event("load"));
    });
    // Os effect das strict-mode atrevessões pode repetir o efeito: o que importa é que o pedido
    // sai (e não vira conversa sozinho).
    expect(posts.length).toBeGreaterThan(0);
    expect(posts.every((p) => p.tipo === "KOF_PONTE")).toBe(true);
  });

  it("anúncio sem token do quadro dispara KOF_INICIAR com o token do pai e KOF_RUNTIME conferido", async () => {
    const { posts, receber } = await montar();
    await abrirConversa(receber);
    const iniciar = posts.find((p) => p.tipo === "KOF_INICIAR")!;
    expect(iniciar).toMatchObject({
      protocolo: PROTOCOLO_KOF,
      html: HTML,
      tetoDePassos: 400_000,
    });
    expect(iniciar.token).toMatch(/^kof-[0-9a-f-]{36}$/);
    await vi.waitFor(() =>
      expect(posts.find((p) => p.tipo === "KOF_RUNTIME")?.token).toBe(iniciar.token),
    );
    await vi.waitFor(() => expect(posts.some((p) => p.tipo === "KOF_RUNTIME")).toBe(true));
    const runtime = posts.find((p) => p.tipo === "KOF_RUNTIME")!.runtime as {
      texto: string;
      sha256: string;
      versao: string;
    };
    expect(runtime.texto).toBe(TEXTO_RUNTIME);
    expect(runtime.sha256).toBe(await sha256Hex(TEXTO_RUNTIME));
    expect(runtime.versao).toBe("0.8.1");
  });

  it('fala com o quadro de origem opaca: envia a "*" e aceita o "null" do sandbox', async () => {
    const { posts, destinos, receber } = await montar();
    // O anúncio chega como o navegador entrega para sandbox sem allow-same-origin.
    await receber(anuncio(), "null");
    await esperarRuntime(posts);
    // Interpretador primeiro (o quadro já o importa); o início abre a conversa em seguida.
    expect(posts.map((p) => p.tipo)).toEqual(["KOF_RUNTIME", "KOF_INICIAR"]);
    expect(destinos.every((alvo) => alvo === "*")).toBe(true);
    // Resposta do quadro com a origem real (só quando não há sandbox) também passa.
    const token = posts.find((p) => p.tipo === "KOF_INICIAR")!.token;
    await receber(
      { protocolo: PROTOCOLO_KOF, tipo: "KOF_ALTURA", token, altura: 640 },
      ORIGEM.origem,
    );
    expect(container.querySelector("iframe")!.getAttribute("style")).toContain(
      "--altura-quadro: 640px",
    );
  });

  it("ignora anúncios e mensagens com token, origem ou tipo forjados", async () => {
    const { posts, receber } = await montar();
    const token = await abrirConversa(receber);
    await esperarRuntime(posts);
    posts.length = 0;
    const aoResultado = vi.fn();
    await receber(
      {
        protocolo: PROTOCOLO_KOF,
        tipo: "KOF_RESULTADO",
        indice: 0,
        output: "x",
        error: null,
        linha: 1,
      },
      "https://evil.test",
    );
    await receber({ ...anuncio("outro-token") });
    await receber({
      protocolo: PROTOCOLO_KOF,
      tipo: "KOF_ALTURA",
      token: "outro-token",
      altura: 999,
    });
    await receber({ protocolo: 2, tipo: "KOF_ALTURA", token, altura: 999 });
    await receber({
      protocolo: PROTOCOLO_KOF,
      tipo: "KOF_EVAL",
      token,
      codigo: "alert(1)",
    });
    void aoResultado;
    expect(posts).toHaveLength(0);
    expect(container.querySelector("iframe")!.getAttribute("style") ?? "").not.toContain("999");
  });

  it("a segunda conversa não recomeça: novo anúncio depois do início é ignorado", async () => {
    const { posts, receber } = await montar();
    await abrirConversa(receber);
    await esperarRuntime(posts);
    posts.length = 0;
    await receber(anuncio());
    await receber(anuncio("outro-token"));
    expect(posts).toHaveLength(0);
  });

  it("KOF_ALTURA move o quadro; o teto de 20.000 px segura um valor absurdo", async () => {
    const { iframe, receber } = await montar();
    const token = await abrirConversa(receber);
    await receber({ protocolo: PROTOCOLO_KOF, tipo: "KOF_ALTURA", token, altura: 812 });
    expect(iframe.getAttribute("style")).toContain("--altura-quadro: 812px");
    await receber({ protocolo: PROTOCOLO_KOF, tipo: "KOF_ALTURA", token, altura: 50_000 });
    expect(iframe.getAttribute("style")).toContain("--altura-quadro: 20000px");
  });

  it("KOF_RESULTADO chega ao callback do chamador", async () => {
    const aoResultado = vi.fn();
    const { receber } = await montar({ aoResultado });
    const token = await abrirConversa(receber);
    await receber({
      protocolo: PROTOCOLO_KOF,
      tipo: "KOF_RESULTADO",
      token,
      indice: 0,
      output: "a",
      error: null,
      linha: 2,
    });
    expect(aoResultado).toHaveBeenCalledWith({ indice: 0, output: "a", error: null, linha: 2 });
  });

  it("busca do documento que falha vira aviso, e o quadro fica sem srcdoc", async () => {
    const buscarQuebrado = async (url: string) => {
      if (url.endsWith("kof-sandbox.html")) throw new TypeError("Failed to fetch");
      return buscarFake(url);
    };
    // Sem o `montar`: ele espera o `srcdoc`, que aqui não vem.
    await act(async () =>
      root.render(
        <KofHtmlFrame html={HTML} origem={ORIGEM} title="Pagina" buscar={buscarQuebrado} />,
      ),
    );
    await vi.waitFor(() => expect(container.textContent).toContain("carregar o quadro"));
    expect(container.querySelector("iframe")?.hasAttribute("srcdoc")).toBe(false);
  });

  it("outro HTML refaz a busca do documento, e o aviso da falha anterior some", async () => {
    const buscarQuebrado = async (url: string) => {
      if (url.endsWith("kof-sandbox.html")) throw new TypeError("Failed to fetch");
      return buscarFake(url);
    };
    await act(async () =>
      root.render(
        <KofHtmlFrame html={HTML} origem={ORIGEM} title="Pagina" buscar={buscarQuebrado} />,
      ),
    );
    await vi.waitFor(() => expect(container.textContent).toContain("carregar o quadro"));
    // A troca de HTML muda a chave e refaz a busca com o `buscar` novo; a falha da chave velha não
    // pode ficar no quadro do HTML novo.
    await act(async () =>
      root.render(
        <KofHtmlFrame
          html={`${HTML}<p>e depois</p>`}
          origem={ORIGEM}
          title="Pagina"
          buscar={buscarFake}
        />,
      ),
    );
    await vi.waitFor(() =>
      expect(container.querySelector("iframe")?.hasAttribute("srcdoc")).toBe(true),
    );
    expect(container.textContent).not.toContain("carregar o quadro");
  });

  it("KOF_ERRO vira aviso visível, e para o canal", async () => {
    const { posts, receber } = await montar();
    const token = await abrirConversa(receber);
    await receber({
      protocolo: PROTOCOLO_KOF,
      tipo: "KOF_ERRO",
      token,
      codigo: "RUNTIME_INVALIDO",
    });
    expect(container.textContent).toContain("recusado pelo quadro");
    posts.length = 0;
    await receber({ protocolo: PROTOCOLO_KOF, tipo: "KOF_ALTURA", token, altura: 400 });
    expect(posts).toHaveLength(0);
  });

  it("interpretador fora do hash registrado: nada é entregue ao quadro, e o aviso aparece", async () => {
    const buscarQuebrado = async (url: string) =>
      url.endsWith("kof-sandbox.html")
        ? FONTE_QUADRO
        : url.endsWith("pacote.json")
          ? JSON.stringify({ versao: "0.8.1", sha256Runtime: "f".repeat(64) })
          : TEXTO_RUNTIME;
    const { posts, receber } = await montar({ buscar: buscarQuebrado });
    await receber(anuncio());
    await vi.waitFor(() => expect(container.textContent).toContain("interpretador"));
    expect(posts.some((p) => p.tipo === "KOF_RUNTIME")).toBe(false);
  });
});
