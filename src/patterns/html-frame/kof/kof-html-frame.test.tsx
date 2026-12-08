// @vitest-environment jsdom
import { act } from "react";

import { webcrypto } from "node:crypto";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { OrigemKof } from "../../../types/patterns/kof-origem.js";

import { KofHtmlFrame } from "./kof-html-frame.js";
import { PROTOCOLO_KOF, sha256Hex } from "./protocolo.js";

// jsdom traz `crypto` sem `subtle` (o quadro usa SHA-256); o webcrypto do node cobre os dois.
if (!globalThis.crypto?.subtle) {
  Object.defineProperty(globalThis, "crypto", { value: webcrypto, configurable: true });
}

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const ORIGEM: OrigemKof = {
  origem: "https://conteudo.test",
  caminhoQuadro: "/kof/kof-sandbox.html",
  caminhoRuntime: "/kof/kof-runtime.mjs",
  caminhoPacote: "/kof/pacote.json",
};
const HTML = '<p>oi</p>\n<script type="text/kof">main() { println("a") }</script>';

const container = document.createElement("div");
document.body.append(container);
const root = createRoot(container);

afterEach(() => act(() => root.render(null)));

const TEXTO_RUNTIME = "export const VERSAO = '0.8.1'; // runtime de mentirinha";
const buscarFake = async (url: string) => {
  if (url.endsWith("pacote.json")) {
    return JSON.stringify({ versao: "0.8.1", sha256Runtime: await sha256Hex(TEXTO_RUNTIME) });
  }
  return TEXTO_RUNTIME;
};

function montar(props: Partial<Parameters<typeof KofHtmlFrame>[0]> = {}) {
  act(() =>
    root.render(
      <KofHtmlFrame html={HTML} origem={ORIGEM} title="Pagina" buscar={buscarFake} {...props} />,
    ),
  );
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
  // O host escuta o window DELE; o evento sintético entra por aqui com o source do quadro. O quadro
  // roda com origem OPACA: o navegador entrega `origin: "null"` — é assim que o teste simula.
  const receber = (dados: unknown, origem = "null") =>
    act(async () => {
      window.dispatchEvent(
        new MessageEvent("message", {
          data: dados,
          origin: origem,
          source: janelaQuadro as unknown as Window,
        }),
      );
      await new Promise((r) => setTimeout(r, 0));
    });
  montagemAtual = { posts };
  return { iframe, posts, destinos, receber };
}

// O primeiro anuncio no navegador vem da ponte do documento, SEM token (o pai escolhe o dele no
// `KOF_INICIAR`); o modulo re-anuncia com o token do pai.
let montagemAtual: { posts: Array<Record<string, unknown>> } = { posts: [] };

/** Abre a conversa como no navegador (anuncio sem token) e devolve o token que o PAI escolheu. */
const abrirConversa = async (receber: (dados: unknown, origem?: string) => Promise<void>) => {
  await receber(anuncio());
  const { posts } = montagemAtual;
  return posts.find((p) => p.tipo === "KOF_INICIAR")!.token as string;
};

const anuncio = (token: string | null = null) => ({
  protocolo: PROTOCOLO_KOF,
  tipo: "KOF_QUADRO_PRONTO",
  token,
});

/** A entrega do interpretador é assíncrona: segura o teste até ela sair (senão ela "chega" no próximo). */
const esperarRuntime = (posts: Array<Record<string, unknown>>) =>
  vi.waitFor(() => expect(posts.some((p) => p.tipo === "KOF_RUNTIME")).toBe(true));

describe("KofHtmlFrame", () => {
  it("sem origem de conteúdo ou sem scripts Kof, não monta quadro", () => {
    montar({ origem: { ...ORIGEM, origem: "" } });
    expect(container.querySelector("iframe")).toBeNull();
    montar({ html: "<p>so html</p>" });
    expect(container.querySelector("iframe")).toBeNull();
  });

  it("o quadro é isolado: origem de conteúdo, sandbox SEM allow-same-origin, no-referrer", () => {
    const { iframe } = montar();
    expect(iframe.getAttribute("src")).toBe("https://conteudo.test/kof/kof-sandbox.html");
    expect(iframe.getAttribute("sandbox")).toBe(
      "allow-scripts allow-popups allow-popups-to-escape-sandbox",
    );
    expect(iframe.getAttribute("sandbox")).not.toContain("allow-same-origin");
    expect(iframe.getAttribute("referrerpolicy")).toBe("no-referrer");
  });

  it("anúncio sem token do quadro dispara KOF_INICIAR com o token do pai e KOF_RUNTIME conferido", async () => {
    const { posts, receber } = montar();
    await receber(anuncio());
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
    const { posts, destinos, receber } = montar();
    // O anúncio chega como o navegador entrega para sandbox sem allow-same-origin.
    await receber(anuncio(), "null");
    await esperarRuntime(posts);
    expect(posts.map((p) => p.tipo)).toEqual(["KOF_INICIAR", "KOF_RUNTIME"]);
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
    const { posts, receber } = montar();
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
    const { posts, receber } = montar();
    await abrirConversa(receber);
    await esperarRuntime(posts);
    posts.length = 0;
    await receber(anuncio());
    await receber(anuncio("outro-token"));
    expect(posts).toHaveLength(0);
  });

  it("KOF_ALTURA move o quadro; o teto de 20.000 px segura um valor absurdo", async () => {
    const { iframe, receber } = montar();
    const token = await abrirConversa(receber);
    await receber({ protocolo: PROTOCOLO_KOF, tipo: "KOF_ALTURA", token, altura: 812 });
    expect(iframe.getAttribute("style")).toContain("--altura-quadro: 812px");
    await receber({ protocolo: PROTOCOLO_KOF, tipo: "KOF_ALTURA", token, altura: 50_000 });
    expect(iframe.getAttribute("style")).toContain("--altura-quadro: 20000px");
  });

  it("KOF_RESULTADO chega ao callback do chamador", async () => {
    const aoResultado = vi.fn();
    const { receber } = montar({ aoResultado });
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

  it("KOF_ERRO vira aviso visível, e para o canal", async () => {
    const { posts, receber } = montar();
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
      url.endsWith("pacote.json")
        ? JSON.stringify({ versao: "0.8.1", sha256Runtime: "f".repeat(64) })
        : TEXTO_RUNTIME;
    const { posts, receber } = montar({ buscar: buscarQuebrado });
    await receber(anuncio());
    await vi.waitFor(() => expect(container.textContent).toContain("interpretador"));
    expect(posts.some((p) => p.tipo === "KOF_RUNTIME")).toBe(false);
  });
});
