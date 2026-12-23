// @vitest-environment jsdom
// @vitest-environment-options {"url":"https://enois.ia.br/games/dev/jogo"}
import { act } from "react";

import { type Root, createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SLOW_LOADING_MS } from "../../lib/games/game-player-state.js";
import { defaultMessages } from "../../messages/default-messages.js";
import type { GamePlayerProps } from "../../types/domain/games/game-player-props.js";

import { GamePlayer } from "./game-player.js";

const messages = defaultMessages.gamePlayer;

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const GAME_URL = "https://jogo.exemplo.com/";
const GAME_ORIGIN = "https://jogo.exemplo.com";

let host: HTMLDivElement;
let root: Root;

function render(props: Partial<GamePlayerProps> = {}) {
  const all: GamePlayerProps = { url: GAME_URL, title: "Jogo de exemplo", ...props };
  act(() => root.render(<GamePlayer {...all} />));
}

const player = () => host.firstElementChild as HTMLElement;
const iframe = () => host.querySelector("iframe");
const button = (label: string) =>
  [...host.querySelectorAll("button")].find((b) => b.textContent?.includes(label));

function play() {
  act(() => button(messages.play)!.click());
}

function send(data: unknown, init: { origin?: string; source?: Window | null } = {}) {
  act(() => {
    window.dispatchEvent(
      new MessageEvent("message", {
        data,
        origin: init.origin ?? GAME_ORIGIN,
        source: init.source === undefined ? iframe()!.contentWindow : init.source,
      }),
    );
  });
}

beforeEach(() => {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.useRealTimers();
});

describe("GamePlayer — ciclo de vida", () => {
  it("começa parado, com o botão Jogar e sem quadro", () => {
    render();
    expect(player().dataset.status).toBe("idle");
    expect(iframe()).toBeNull();
    expect(button(messages.play)).toBeDefined();
    expect(button(messages.fullscreen)!.disabled).toBe(true);
  });

  it("Jogar cria o quadro isolado e avisa o início", () => {
    const onStart = vi.fn();
    render({ onStart });
    play();

    const frame = iframe()!;
    expect(frame.getAttribute("src")).toBe(GAME_URL);
    expect(frame.getAttribute("sandbox")).toBe(
      "allow-scripts allow-same-origin allow-pointer-lock",
    );
    expect(frame.getAttribute("allow")).toBe("fullscreen; gamepad; autoplay");
    expect(frame.getAttribute("referrerpolicy")).toBe("no-referrer");
    expect(player().dataset.status).toBe("loading");
    expect(onStart).toHaveBeenCalledWith(false, 1);
  });

  it("enois:loading mostra o progresso", () => {
    render();
    play();
    send({ type: "enois:loading", version: 1, progress: 65 });

    expect(host.textContent).toContain(messages.loadingProgress(65));
    expect(host.querySelector('[role="progressbar"]')!.getAttribute("aria-valuenow")).toBe("65");
  });

  it("enois:ready marca o jogo como pronto", () => {
    render();
    play();
    send({ type: "enois:loading", version: 1, progress: 90 });
    send({ type: "enois:ready", version: 1 });

    expect(player().dataset.status).toBe("ready");
    expect(host.textContent).toContain(messages.ready);
    expect(host.querySelector('[role="progressbar"]')).toBeNull();
  });

  it("enois:error mostra a mensagem e Tentar de novo recria o quadro", () => {
    const onStart = vi.fn();
    render({ onStart });
    play();
    const first = iframe();
    send({ type: "enois:error", version: 1, message: "Falha na inicialização do jogo" });

    const alert = host.querySelector('[role="alert"]')!;
    expect(alert.textContent).toContain(messages.errorDetail("Falha na inicialização do jogo"));

    act(() => (alert.querySelector("button") as HTMLButtonElement).click());
    expect(player().dataset.status).toBe("loading");
    expect(iframe()).not.toBe(first);
    expect(onStart).toHaveBeenLastCalledWith(true, 2);
  });

  it("progresso inválido é descartado sem mudar a tela", () => {
    render();
    play();
    send({ type: "enois:loading", version: 1, progress: 40 });
    for (const progress of [-5, 101, "70", Number.NaN]) {
      send({ type: "enois:loading", version: 1, progress });
    }
    expect(host.textContent).toContain(messages.loadingProgress(40));
  });

  it("mensagens malformadas não quebram o player", () => {
    render();
    play();
    for (const data of [
      null,
      undefined,
      "enois:ready",
      42,
      [],
      {},
      { type: "enois:ready", version: "x" },
    ]) {
      send(data);
    }
    expect(player().dataset.status).toBe("loading");
    expect(iframe()).not.toBeNull();
  });

  it("jogo sem protocolo fica em unverified, sem erro e com o quadro na tela", () => {
    render();
    play();
    act(() => iframe()!.dispatchEvent(new Event("load")));

    expect(player().dataset.status).toBe("unverified");
    expect(host.querySelector('[role="alert"]')).toBeNull();
    expect(host.textContent).toContain(messages.unverified);
    expect(iframe()).not.toBeNull();
  });

  it("carregamento demorado só avisa — o quadro nunca é desmontado", () => {
    vi.useFakeTimers();
    render();
    play();
    send({ type: "enois:loading", version: 1, progress: 3 });
    const frame = iframe();

    act(() => vi.advanceTimersByTime(SLOW_LOADING_MS + 1));
    expect(host.textContent).toContain(messages.slow);
    expect(player().dataset.status).toBe("loading");

    act(() => vi.advanceTimersByTime(10 * 60_000));
    expect(iframe()).toBe(frame);

    send({ type: "enois:ready", version: 1 });
    expect(player().dataset.status).toBe("ready");
    expect(host.textContent).not.toContain(messages.slow);
  });

  it("jogo antigo sem load nem mensagem também continua montado depois do tempo", () => {
    vi.useFakeTimers();
    render();
    play();
    const frame = iframe();
    act(() => vi.advanceTimersByTime(SLOW_LOADING_MS * 10));
    expect(player().dataset.status).toBe("unverified");
    expect(iframe()).toBe(frame);
  });
  it("a dica de tela cheia do celular some sozinha", () => {
    vi.useFakeTimers();
    render({ tallOnMobile: true });
    expect(host.textContent).toContain(messages.mobileHint);

    act(() => vi.advanceTimersByTime(3000));
    expect(host.textContent).not.toContain(messages.mobileHint);
  });
});

describe("GamePlayer — origem e janela", () => {
  it("ignora origem diferente, mesmo parecida", () => {
    render();
    play();
    for (const origin of [
      "https://jogo.exemplo.com.evil.com",
      "http://jogo.exemplo.com",
      "https://evil.com",
      "null",
    ]) {
      send({ type: "enois:ready", version: 1 }, { origin });
    }
    expect(player().dataset.status).toBe("loading");
  });

  it("ignora a origem certa vinda de outra janela", () => {
    const other = document.createElement("iframe");
    document.body.appendChild(other);
    render();
    play();

    send({ type: "enois:ready", version: 1 }, { source: other.contentWindow });
    send({ type: "enois:ready", version: 1 }, { source: window });
    send({ type: "enois:ready", version: 1 }, { source: null });

    expect(player().dataset.status).toBe("loading");
    other.remove();
  });

  it("ignora o quadro antigo depois de Tentar de novo", () => {
    render();
    play();
    const oldWindow = iframe()!.contentWindow;
    send({ type: "enois:error", version: 1 });
    act(() => (host.querySelector('[role="alert"] button') as HTMLButtonElement).click());

    send({ type: "enois:error", version: 1, message: "atrasada" }, { source: oldWindow });
    expect(player().dataset.status).toBe("loading");
  });

  it("não reage a nada depois de desmontar", () => {
    const added = vi.spyOn(window, "addEventListener");
    const removed = vi.spyOn(window, "removeEventListener");
    const onShareRequest = vi.fn();
    render({ onShareRequest });
    play();
    const frameWindow = iframe()!.contentWindow;
    act(() => root.unmount());

    const listeners = (spy: typeof added) =>
      spy.mock.calls.filter(([type]) => type === "message").map(([, listener]) => listener);
    expect(listeners(added).length).toBeGreaterThan(0);
    expect(listeners(removed)).toEqual(expect.arrayContaining(listeners(added)));
    added.mockRestore();
    removed.mockRestore();

    expect(() =>
      window.dispatchEvent(
        new MessageEvent("message", {
          data: { type: "enois:share", texto: "oi" },
          origin: GAME_ORIGIN,
          source: frameWindow,
        }),
      ),
    ).not.toThrow();
    expect(onShareRequest).not.toHaveBeenCalled();
    root = createRoot(host);
  });

  it("jogo na mesma origem do Énóis perde allow-same-origin", () => {
    render({ url: `${window.location.origin}/jogo.html` });
    play();
    expect(iframe()!.getAttribute("sandbox")).toBe("allow-scripts allow-pointer-lock");
  });

  it("endereço que não é https não vira quadro nem link", () => {
    render({ url: "javascript:alert(1)" });
    expect(button(messages.unsupportedUrl)!.disabled).toBe(true);
    expect(host.querySelector("a")).toBeNull();
  });
});

describe("GamePlayer — mensagens que já existiam", () => {
  it("identity responde só ao quadro e só com a origem exata", () => {
    render({ identity: { session: 1, token: "tok_opaco" } });
    play();
    const post = vi.spyOn(iframe()!.contentWindow!, "postMessage");

    send({ type: "enois:identity" });
    expect(post).toHaveBeenCalledWith({ type: "enois:identity", token: "tok_opaco" }, GAME_ORIGIN);
  });

  it("identity pedida antes do token é respondida quando ele chega", () => {
    render({ identity: null });
    play();
    const post = vi.spyOn(iframe()!.contentWindow!, "postMessage");

    send({ type: "enois:identity" });
    expect(post).not.toHaveBeenCalled();

    render({ identity: { session: 1, token: "tok_novo" } });
    expect(post).toHaveBeenCalledTimes(1);
    expect(post).toHaveBeenCalledWith({ type: "enois:identity", token: "tok_novo" }, GAME_ORIGIN);
  });

  it("token da sessão anterior não é entregue depois de Tentar de novo", () => {
    render({ identity: { session: 1, token: "tok_sessao_1" } });
    play();
    send({ type: "enois:error", version: 1 });
    act(() => (host.querySelector('[role="alert"] button') as HTMLButtonElement).click());
    const post = vi.spyOn(iframe()!.contentWindow!, "postMessage");

    send({ type: "enois:identity" });
    expect(post).not.toHaveBeenCalled();

    render({ identity: { session: 2, token: "tok_sessao_2" } });
    expect(post).toHaveBeenCalledTimes(1);
    expect(post).toHaveBeenCalledWith(
      { type: "enois:identity", token: "tok_sessao_2" },
      GAME_ORIGIN,
    );
  });

  it("pedidos chegam com a sessão do quadro que os fez", () => {
    const onSpendRequest = vi.fn();
    render({ onSpendRequest });
    play();
    send({ type: "enois:error", version: 1 });
    act(() => (host.querySelector('[role="alert"] button') as HTMLButtonElement).click());
    send({ type: "enois:spend", amount: 5, requestId: "r-2" });
    expect(onSpendRequest).toHaveBeenCalledWith({ amount: 5, motivo: "", requestId: "r-2" }, 2);
  });

  it("sem identity (moderação) o pedido é ignorado", () => {
    render();
    play();
    const post = vi.spyOn(iframe()!.contentWindow!, "postMessage");
    send({ type: "enois:identity" });
    expect(post).not.toHaveBeenCalled();
  });

  it("share e spend viram pedidos para a página, nunca ação direta", () => {
    const onShareRequest = vi.fn();
    const onSpendRequest = vi.fn();
    render({ onShareRequest, onSpendRequest });
    play();

    send({ type: "enois:share", texto: "Nível 10!", imagem: "data:image/png;base64,AAAA" });
    send({ type: "enois:spend", amount: 5, motivo: "Poção", requestId: "r-1" });
    send({ type: "enois:spend", amount: -5, requestId: "r-2" });

    expect(onShareRequest).toHaveBeenCalledWith(
      { texto: "Nível 10!", imagem: "data:image/png;base64,AAAA" },
      1,
    );
    expect(onSpendRequest).toHaveBeenCalledTimes(1);
    expect(onSpendRequest).toHaveBeenCalledWith(
      { amount: 5, motivo: "Poção", requestId: "r-1" },
      1,
    );
  });

  it("mensagens de outra origem não pedem nada", () => {
    const onSpendRequest = vi.fn();
    render({ onSpendRequest });
    play();
    send({ type: "enois:spend", amount: 5, requestId: "r-1" }, { origin: "https://evil.com" });
    expect(onSpendRequest).not.toHaveBeenCalled();
  });
});

describe("GamePlayer — resposta ao pedido de gasto", () => {
  const withSpend = (result: GamePlayerProps["spendResult"]) => ({
    onSpendRequest: vi.fn(),
    spendResult: result,
  });

  it("o resultado do gasto volta para o quadro que pediu, na origem dele", () => {
    render(withSpend(null));
    play();
    const post = vi.spyOn(iframe()!.contentWindow!, "postMessage");
    send({ type: "enois:spend", amount: 5, motivo: "Poção", requestId: "r-1" });

    render(withSpend({ requestId: "r-1", status: "PAID" }));
    expect(post).toHaveBeenCalledWith(
      { type: "enois:spend", requestId: "r-1", status: "PAID" },
      GAME_ORIGIN,
    );
  });

  it("o mesmo resultado não é reenviado ao jogo, e o próximo pedido recebe o dele", () => {
    render(withSpend(null));
    play();
    const post = vi.spyOn(iframe()!.contentWindow!, "postMessage");
    render(withSpend({ requestId: "r-1", status: "DECLINED" }));
    render(withSpend({ requestId: "r-1", status: "DECLINED" }));

    expect(
      post.mock.calls.filter(([m]) => (m as { requestId: string }).requestId === "r-1"),
    ).toHaveLength(1);

    send({ type: "enois:spend", amount: 3, requestId: "r-2" });
    render(withSpend({ requestId: "r-2", status: "FAILED" }));
    expect(post).toHaveBeenCalledWith(
      { type: "enois:spend", requestId: "r-2", status: "FAILED" },
      GAME_ORIGIN,
    );
  });

  it("sem resultado o jogo não recebe resposta nenhuma", () => {
    render(withSpend(null));
    play();
    const post = vi.spyOn(iframe()!.contentWindow!, "postMessage");
    render(withSpend(null));
    expect(post).not.toHaveBeenCalled();
  });
});

describe("GamePlayer — vínculo do progresso (enois:link)", () => {
  const withLink = (result: GamePlayerProps["linkResult"]) => ({
    onLinkRequest: vi.fn(),
    linkResult: result,
  });

  it("o pedido de vínculo vira callback com a sessão do quadro que pediu", () => {
    const onLinkRequest = vi.fn();
    render({ onLinkRequest });
    play();
    send({ type: "enois:link" });
    expect(onLinkRequest).toHaveBeenCalledWith(1);

    send({ type: "enois:error", version: 1 });
    act(() => (host.querySelector('[role="alert"] button') as HTMLButtonElement).click());
    send({ type: "enois:link" });
    expect(onLinkRequest).toHaveBeenLastCalledWith(2);
  });

  it("sem onLinkRequest o pedido é ignorado", () => {
    render();
    play();
    const post = vi.spyOn(iframe()!.contentWindow!, "postMessage");
    send({ type: "enois:link" });
    render({ linkResult: { session: 1, linked: true } });
    expect(post).not.toHaveBeenCalled();
  });

  it("a resposta volta para o quadro que pediu, na origem dele, uma vez só", () => {
    render(withLink(null));
    play();
    const post = vi.spyOn(iframe()!.contentWindow!, "postMessage");
    send({ type: "enois:link" });

    render(withLink({ session: 1, linked: true }));
    render(withLink({ session: 1, linked: true }));

    const respostas = post.mock.calls.filter(
      ([m]) => (m as { type: string }).type === "enois:link",
    );
    expect(respostas).toEqual([[{ type: "enois:link", vinculado: true }, GAME_ORIGIN]]);
  });

  it("recusa também responde, com vinculado false", () => {
    render(withLink(null));
    play();
    const post = vi.spyOn(iframe()!.contentWindow!, "postMessage");
    send({ type: "enois:link" });
    render(withLink({ session: 1, linked: false }));
    expect(post).toHaveBeenCalledWith({ type: "enois:link", vinculado: false }, GAME_ORIGIN);
  });

  it("resposta de outra sessão ou sem pedido não vai para o jogo", () => {
    render(withLink(null));
    play();
    const post = vi.spyOn(iframe()!.contentWindow!, "postMessage");

    render(withLink({ session: 1, linked: true }));
    expect(post).not.toHaveBeenCalled();

    send({ type: "enois:link" });
    render(withLink({ session: 2, linked: true }));
    expect(post).not.toHaveBeenCalled();
  });
});
