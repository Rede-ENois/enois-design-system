// @vitest-environment jsdom
import { act } from "react";

import { type Root, createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { defaultMessages } from "../../../messages/default-messages.js";
import type { DesviaProps } from "../../../types/domain/games/desvia-props.js";

import { Desvia } from "./desvia.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const messages = defaultMessages.desvia;

let host: HTMLDivElement;
let root: Root;

function baseProps(overrides: Partial<DesviaProps> = {}): DesviaProps {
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

function render(props: DesviaProps) {
  act(() => root.render(<Desvia {...props} />));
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

describe("view do Desvia", () => {
  it("mostra carregando, erro, convite com custo da batida, controles e movimento por seta e ponteiro", () => {
    render(baseProps({ loading: true }));
    expect(host.textContent).toContain(messages.loading);
    expect(byTestId("desvia-board")).toBeNull();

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
    expect(byTestId("desvia-lives")?.dataset.lives).toBe("3");
    expect(byTestId("desvia-best")?.textContent).toContain("Recorde: 120");
    act(() => byTestId("desvia-sound")!.click());
    expect(onToggleSound).toHaveBeenCalledTimes(1);

    act(() => byTestId("desvia-start")!.click());
    expect(onRunStarted).toHaveBeenCalledTimes(1);
    const board = byTestId("desvia-board")!;
    expect(board.dataset.status).toBe("playing");
    expect(board.dataset.shipX).toBe("0.500");

    act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft" }));
    });
    now = 1_100;
    act(() => pendingFrame!(now));
    expect(Number(board.dataset.shipX)).toBeLessThan(0.5);
    act(() => {
      window.dispatchEvent(new KeyboardEvent("keyup", { key: "ArrowLeft" }));
    });
    const stoppedX = board.dataset.shipX;
    now = 1_200;
    act(() => pendingFrame!(now));
    expect(board.dataset.shipX).toBe(stoppedX);

    vi.spyOn(board, "getBoundingClientRect").mockReturnValue({
      x: 0,
      y: 0,
      left: 0,
      top: 0,
      right: 400,
      bottom: 440,
      width: 400,
      height: 440,
      toJSON: () => ({}),
    });
    act(() => {
      board.dispatchEvent(new MouseEvent("pointermove", { bubbles: true, clientX: 320 }));
    });
    expect(board.dataset.shipX).toBe("0.800");
  });

  it("pega estrela, bate três vezes e mostra resumo, recompensa, perda e reinício", () => {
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
        loss: { status: "charged", amountLabel: "3 faíscas" },
        onRunFinished,
      }),
    );
    act(() => byTestId("desvia-start")!.click());
    const board = byTestId("desvia-board")!;

    for (let frame = 0; frame < 250 && board.dataset.status === "playing"; frame += 1) {
      now += 100;
      act(() => pendingFrame!(now));
    }
    expect(onRunFinished).toHaveBeenCalledTimes(1);
    const result = onRunFinished.mock.calls[0]![0] as {
      score: number;
      stars: number;
      mistakes: number;
      durationMs: number;
    };
    expect(result.mistakes).toBe(3);
    expect(result.stars).toBe(1);
    expect(result.score).toBeGreaterThanOrEqual(150);
    expect(result.durationMs).toBeGreaterThanOrEqual(6_000);
    expect(board.dataset.status).toBe("finished");
    expect(byTestId("desvia-finish")).not.toBeNull();
    expect(byTestId("desvia-finish")?.textContent).toContain(messages.finishMistakes);
    expect(byTestId("desvia-final-score")?.textContent).toBe(String(result.score));
    expect(byTestId("desvia-reward")?.dataset.rewardStatus).toBe("granted");
    expect(byTestId("desvia-reward")?.textContent).toContain("Você ganhou 5 faíscas!");
    expect(byTestId("desvia-loss")?.dataset.lossStatus).toBe("charged");
    expect(byTestId("desvia-loss")?.textContent).toContain("Perdeu 3 faíscas");

    act(() => byTestId("desvia-again")!.click());
    expect(byTestId("desvia-board")?.dataset.status).toBe("playing");
    expect(byTestId("desvia-score")?.textContent).toBe("0");
    expect(byTestId("desvia-lives")?.dataset.lives).toBe("3");
  });
});
