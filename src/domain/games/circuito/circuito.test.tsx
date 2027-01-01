// @vitest-environment jsdom
import { act } from "react";

import { type Root, createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { defaultMessages } from "../../../messages/default-messages.js";
import type { CircuitoProps } from "../../../types/domain/games/circuito-props.js";

import { Circuito } from "./circuito.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const messages = defaultMessages.circuito;

let host: HTMLDivElement;
let root: Root;

function baseProps(overrides: Partial<CircuitoProps> = {}): CircuitoProps {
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

function render(props: CircuitoProps) {
  act(() => root.render(<Circuito {...props} />));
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

describe("view do Circuito", () => {
  it("mostra carregando, erro, convite com custo do curto e gira tubos por clique e teclado", () => {
    render(baseProps({ loading: true }));
    expect(host.textContent).toContain(messages.loading);
    expect(byTestId("circuito-board")).toBeNull();

    const onRetryLoad = vi.fn();
    render(baseProps({ loadError: true, onRetryLoad }));
    expect(host.textContent).toContain(messages.loadError);
    act(() => buttonWith(messages.retry)!.click());
    expect(onRetryLoad).toHaveBeenCalledTimes(1);

    let now = 1_000;
    vi.spyOn(performance, "now").mockImplementation(() => now);
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const onRunStarted = vi.fn();
    const onToggleSound = vi.fn();
    const onRunFinished = vi.fn();
    render(
      baseProps({
        onRunStarted,
        onToggleSound,
        onRunFinished,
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
    expect(byTestId("circuito-lives")?.dataset.lives).toBe("3");
    expect(byTestId("circuito-best")?.textContent).toContain("Recorde: 120");
    act(() => byTestId("circuito-sound")!.click());
    expect(onToggleSound).toHaveBeenCalledTimes(1);

    act(() => byTestId("circuito-start")!.click());
    expect(onRunStarted).toHaveBeenCalledTimes(1);
    const board = byTestId("circuito-board")!;
    expect(board.dataset.status).toBe("playing");
    expect(byTestId("circuito-board-label")?.textContent).toContain(messages.boardLabel(1));
    expect(host.querySelectorAll('[data-testid^="circuito-tile-"]')).toHaveLength(16);
    expect(host.querySelectorAll('[data-lamp="true"]')).toHaveLength(2);

    const tile0 = byTestId("circuito-tile-0")!;
    const beforeRotation = Number(tile0.dataset.rotation);
    act(() => tile0.click());
    expect(Number(tile0.dataset.rotation)).toBe((beforeRotation + 1) % 4);
    expect(tile0.dataset.selected).toBe("true");

    act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight" }));
    });
    expect(board.dataset.cursor).toBe("1");
    act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown" }));
    });
    expect(board.dataset.cursor).toBe("5");
    const tile5 = byTestId("circuito-tile-5")!;
    const beforeTile5 = Number(tile5.dataset.rotation);
    act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: " " }));
    });
    expect(Number(tile5.dataset.rotation)).toBe((beforeTile5 + 1) % 4);

    // Três curtos-circuitos: cada Ligar sem a luz acesa custa uma vida e encerra no terceiro.
    for (let short = 1; short <= 3; short++) {
      now += 500;
      act(() => byTestId("circuito-energize")!.click());
      expect(board.dataset.mistakes).toBe(String(short));
      expect(byTestId("circuito-lives")?.dataset.lives).toBe(String(3 - short));
    }
    expect(onRunFinished).toHaveBeenCalledTimes(1);
    const result = onRunFinished.mock.calls[0]![0] as {
      score: number;
      boards: number;
      mistakes: number;
      durationMs: number;
    };
    expect(result.mistakes).toBe(3);
    expect(result.score).toBe(0);
    expect(byTestId("circuito-finish")?.textContent).toContain(messages.finishMistakes);
    expect(byTestId("circuito-board")?.dataset.finishReason).toBe("mistakes");
  });

  it("resolve o quadro girando os tubos até a rotação 0, soma 200 e abre o quadro 2", () => {
    let now = 1_000;
    vi.spyOn(performance, "now").mockImplementation(() => now);
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const onRunFinished = vi.fn();
    render(baseProps({ onRunFinished }));
    act(() => byTestId("circuito-start")!.click());
    const board = byTestId("circuito-board")!;
    for (let index = 0; index < 16; index++) {
      const tile = byTestId(`circuito-tile-${index}`)!;
      const rotation = Number(tile.dataset.rotation);
      const clicks = (4 - rotation) % 4;
      for (let click = 0; click < clicks; click++) {
        act(() => byTestId(`circuito-tile-${index}`)!.click());
      }
    }
    now += 1_000;
    act(() => byTestId("circuito-energize")!.click());
    expect(byTestId("circuito-score")?.textContent).toBe("200");
    expect(board.dataset.boards).toBe("1");
    expect(board.dataset.mistakes).toBe("0");
    expect(byTestId("circuito-board-label")?.textContent).toContain(messages.boardLabel(2));
    expect(byTestId("circuito-lives")?.dataset.lives).toBe("3");

    act(() => byTestId("circuito-finish-button")!.click());
    expect(onRunFinished).toHaveBeenCalledTimes(1);
    const result = onRunFinished.mock.calls[0]![0] as {
      score: number;
      boards: number;
      durationMs: number;
    };
    expect(result.score).toBe(200);
    expect(result.boards).toBe(1);
    expect(result.durationMs).toBe(1_000);
    expect(byTestId("circuito-finish")?.textContent).toContain(messages.finishManual);

    act(() => byTestId("circuito-again")!.click());
    expect(byTestId("circuito-board")?.dataset.status).toBe("playing");
    expect(byTestId("circuito-score")?.textContent).toBe("0");
    expect(byTestId("circuito-lives")?.dataset.lives).toBe("3");
  });

  it("termina sozinho aos 60 s e mostra recompensa, perda perdoada e bônus de recorde", () => {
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
        reward: "granted",
        loss: { status: "waived" },
        recordBonusLabel: "10 faíscas",
        onRunFinished,
      }),
    );
    act(() => byTestId("circuito-start")!.click());
    const board = byTestId("circuito-board")!;
    for (let frame = 0; frame < 650 && board.dataset.status === "playing"; frame += 1) {
      now += 100;
      act(() => pendingFrame!(now));
    }
    expect(onRunFinished).toHaveBeenCalledTimes(1);
    const result = onRunFinished.mock.calls[0]![0] as { durationMs: number };
    expect(result.durationMs).toBe(60_000);
    expect(byTestId("circuito-finish")?.textContent).toContain(messages.finishTime);
    expect(byTestId("circuito-reward")?.dataset.rewardStatus).toBe("granted");
    expect(byTestId("circuito-reward")?.textContent).toContain("Você ganhou 5 faíscas!");
    expect(byTestId("circuito-reward")?.textContent).toContain("Bônus de recorde: 10 faíscas!");
    expect(byTestId("circuito-loss")?.dataset.lossStatus).toBe("waived");
    expect(byTestId("circuito-loss")?.textContent).toContain(messages.lossWaived);
  }, 20_000);
});
