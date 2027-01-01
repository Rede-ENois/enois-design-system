// @vitest-environment jsdom
import { act } from "react";

import { type Root, createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { defaultMessages } from "../../../messages/default-messages.js";
import type { LabirintoProps } from "../../../types/domain/games/labirinto-props.js";

import { Labirinto } from "./labirinto.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const messages = defaultMessages.labirinto;

let host: HTMLDivElement;
let root: Root;

function baseProps(overrides: Partial<LabirintoProps> = {}): LabirintoProps {
  return {
    loading: false,
    loadError: false,
    onRetryLoad: vi.fn(),
    goal: 800,
    rewardLabel: "5 faíscas",
    lossPerMistakeLabel: "1 faísca",
    bestScore: 0,
    soundEnabled: true,
    reward: "idle",
    loss: { status: "idle" },
    loginHref: "/entrar",
    onToggleSound: vi.fn(),
    onRunStarted: vi.fn(),
    onRunFinished: vi.fn(),
    onRetryReward: vi.fn(),
    ...overrides,
  };
}

function render(props: LabirintoProps) {
  act(() => root.render(<Labirinto {...props} />));
}

const byTestId = (id: string) => host.querySelector(`[data-testid="${id}"]`) as HTMLElement | null;
const buttonWith = (text: string) =>
  [...host.querySelectorAll("button")].find((button) => button.textContent?.includes(text));

beforeEach(() => {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  vi.spyOn(window, "requestAnimationFrame").mockImplementation(() => 1);
  vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {});
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.restoreAllMocks();
});

describe("view do Labirinto", () => {
  it("mostra carregando, erro, convite com custo da queda, e inclina com teclado e ponteiro", () => {
    render(baseProps({ loading: true }));
    expect(host.textContent).toContain(messages.loading);
    expect(byTestId("labirinto-board")).toBeNull();

    const onRetryLoad = vi.fn();
    render(baseProps({ loadError: true, onRetryLoad }));
    expect(host.textContent).toContain(messages.loadError);
    act(() => buttonWith(messages.retry)!.click());
    expect(onRetryLoad).toHaveBeenCalledTimes(1);

    let now = 1_000;
    vi.spyOn(performance, "now").mockImplementation(() => now);
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    let pendingFrame: FrameRequestCallback | null = null;
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
      pendingFrame = callback;
      return 1;
    });
    const onRunStarted = vi.fn();
    const onToggleSound = vi.fn();
    render(
      baseProps({
        onRunStarted,
        onToggleSound,
        bestScore: 120,
        backHref: "/experiencias",
      }),
    );
    expect(host.textContent).toContain(messages.title);
    expect(host.textContent).toContain("5 faíscas por partida");
    expect(host.textContent).toContain("1 faísca");
    expect(host.querySelector('a[href="/experiencias"]')?.textContent).toContain(
      messages.backToHub,
    );
    expect(byTestId("labirinto-lives")?.dataset.lives).toBe("3");
    expect(byTestId("labirinto-best")?.textContent).toContain("Recorde: 120");
    act(() => byTestId("labirinto-sound")!.click());
    expect(onToggleSound).toHaveBeenCalledTimes(1);

    act(() => byTestId("labirinto-start")!.click());
    expect(onRunStarted).toHaveBeenCalledTimes(1);
    const board = byTestId("labirinto-board")!;
    expect(board.dataset.status).toBe("playing");
    expect(byTestId("labirinto-ball")).not.toBeNull();
    expect(byTestId("labirinto-exit")).not.toBeNull();
    expect(host.textContent).toContain(messages.roomLabel(1));

    act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight" }));
    });
    expect(board.dataset.tiltX).toBe("1.00");
    now = 1_100;
    act(() => pendingFrame!(now));
    expect(Number(board.dataset.ballX)).toBeGreaterThan(1.5);
    act(() => {
      window.dispatchEvent(new KeyboardEvent("keyup", { key: "ArrowRight" }));
    });
    expect(board.dataset.tiltX).toBe("0.00");

    vi.spyOn(board, "getBoundingClientRect").mockReturnValue({
      x: 0,
      y: 0,
      left: 0,
      top: 0,
      right: 360,
      bottom: 520,
      width: 360,
      height: 520,
      toJSON: () => ({}),
    });
    act(() => {
      board.dispatchEvent(new MouseEvent("pointermove", { bubbles: true, clientX: 180 }));
    });
    expect(board.dataset.tiltX).toBe("0.00");
    act(() => {
      board.dispatchEvent(new MouseEvent("pointermove", { bubbles: true, clientX: 340 }));
    });
    expect(Number(board.dataset.tiltX)).toBeGreaterThan(0.5);
    expect(Number(board.dataset.tiltY)).toBeLessThan(0);
    act(() => {
      board.dispatchEvent(new MouseEvent("pointerup", { bubbles: true }));
    });
    expect(board.dataset.tiltX).toBe("0.00");
    expect(board.dataset.tiltY).toBe("0.00");
  });

  it("encerra no botão, mostra resumo, recompensa, perda e permite jogar de novo", () => {
    const now = 1_000;
    vi.spyOn(performance, "now").mockImplementation(() => now);
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const onRunFinished = vi.fn();
    render(
      baseProps({
        reward: "granted",
        loss: { status: "charged", amountLabel: "2 faíscas" },
        onRunFinished,
      }),
    );
    act(() => byTestId("labirinto-start")!.click());
    expect(byTestId("labirinto-board")?.dataset.status).toBe("playing");
    act(() => byTestId("labirinto-finish-button")!.click());
    expect(onRunFinished).toHaveBeenCalledTimes(1);
    const result = onRunFinished.mock.calls[0]![0] as {
      score: number;
      rooms: number;
      stars: number;
      mistakes: number;
      durationMs: number;
    };
    expect(result).toEqual({ score: 0, rooms: 0, stars: 0, mistakes: 0, durationMs: 0 });
    expect(byTestId("labirinto-finish")?.textContent).toContain(messages.finishManual);
    expect(byTestId("labirinto-reward")?.dataset.rewardStatus).toBe("granted");
    expect(byTestId("labirinto-reward")?.textContent).toContain("Você ganhou 5 faíscas!");
    expect(byTestId("labirinto-loss")?.dataset.lossStatus).toBe("charged");
    expect(byTestId("labirinto-loss")?.textContent).toContain("Perdeu 2 faíscas");

    act(() => byTestId("labirinto-again")!.click());
    expect(byTestId("labirinto-board")?.dataset.status).toBe("playing");
    expect(byTestId("labirinto-score")?.textContent).toBe("0");
    expect(byTestId("labirinto-lives")?.dataset.lives).toBe("3");
  });

  it("termina sozinho aos 60 s e mostra perda perdoada e bônus de recorde", () => {
    let now = 1_000;
    vi.spyOn(performance, "now").mockImplementation(() => now);
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    let pendingFrame: FrameRequestCallback | null = null;
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
      pendingFrame = callback;
      return 1;
    });
    const onRunFinished = vi.fn();
    render(
      baseProps({
        loss: { status: "waived" },
        recordBonusLabel: "10 faíscas",
        onRunFinished,
      }),
    );
    act(() => byTestId("labirinto-start")!.click());
    const board = byTestId("labirinto-board")!;
    for (let frame = 0; frame < 700 && board.dataset.status === "playing"; frame += 1) {
      now += 100;
      act(() => pendingFrame!(now));
    }
    expect(onRunFinished).toHaveBeenCalledTimes(1);
    const result = onRunFinished.mock.calls[0]![0] as { durationMs: number };
    expect(result.durationMs).toBe(60_000);
    expect(byTestId("labirinto-finish")?.textContent).toContain(messages.finishTime);
    expect(byTestId("labirinto-loss")?.dataset.lossStatus).toBe("waived");
    expect(byTestId("labirinto-loss")?.textContent).toContain(messages.lossWaived);
    expect(byTestId("labirinto-record-bonus")?.textContent).toContain(
      "Bônus de recorde: 10 faíscas!",
    );
  }, 20_000);
});
