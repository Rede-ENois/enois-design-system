// @vitest-environment jsdom
import { act } from "react";

import { type Root, createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { defaultMessages } from "../../../messages/default-messages.js";
import type { BalancaProps } from "../../../types/domain/games/balanca-props.js";

import { Balanca } from "./balanca.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const messages = defaultMessages.balanca;

let host: HTMLDivElement;
let root: Root;

function baseProps(overrides: Partial<BalancaProps> = {}): BalancaProps {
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

function render(props: BalancaProps) {
  act(() => root.render(<Balanca {...props} />));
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

describe("view da Balança", () => {
  it("mostra carregando, erro, convite e move o apoio com o ponteiro e o teclado", () => {
    render(baseProps({ loading: true }));
    expect(host.textContent).toContain(messages.loading);
    expect(byTestId("balanca-arena")).toBeNull();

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
    expect(byTestId("balanca-lives")?.dataset.lives).toBe("3");
    expect(byTestId("balanca-best")?.textContent).toContain("Recorde: 120");
    act(() => byTestId("balanca-sound")!.click());
    expect(onToggleSound).toHaveBeenCalledTimes(1);

    act(() => byTestId("balanca-start")!.click());
    expect(onRunStarted).toHaveBeenCalledTimes(1);
    const arena = byTestId("balanca-arena")!;
    expect(arena.dataset.status).toBe("playing");
    expect(host.textContent).toContain(messages.moveHint);
    vi.spyOn(arena, "getBoundingClientRect").mockReturnValue({
      x: 0,
      y: 0,
      left: 0,
      top: 0,
      right: 400,
      bottom: 240,
      width: 400,
      height: 240,
      toJSON: () => ({}),
    });
    act(() => {
      arena.dispatchEvent(new MouseEvent("pointermove", { bubbles: true, clientX: 300 }));
    });
    expect(Number(arena.dataset.fulcrum)).toBeCloseTo(0.35, 3);
    act(() => {
      arena.dispatchEvent(new MouseEvent("pointermove", { bubbles: true, clientX: 400 }));
    });
    expect(Number(arena.dataset.fulcrum)).toBeCloseTo(0.7, 3);

    act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft" }));
    });
    now += 100;
    act(() => pendingFrame!(now));
    expect(Number(arena.dataset.fulcrum)).toBeCloseTo(0.53, 2);
    act(() => {
      window.dispatchEvent(new KeyboardEvent("keyup", { key: "ArrowLeft" }));
    });
    const stopped = Number(arena.dataset.fulcrum);
    now += 100;
    act(() => pendingFrame!(now));
    expect(Number(arena.dataset.fulcrum)).toBeCloseTo(stopped, 3);
  });

  it("equilibra peso no centro, soma 50, encerra e mostra recompensa, perda perdoada e bônus", () => {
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
    act(() => byTestId("balanca-start")!.click());
    const arena = byTestId("balanca-arena")!;
    expect(arena.dataset.status).toBe("playing");
    for (let frame = 0; frame < 300 && arena.dataset.settledCount === "0"; frame += 1) {
      now += 16;
      act(() => pendingFrame!(now));
    }
    expect(arena.dataset.settledCount).toBe("1");
    expect(arena.dataset.mistakes).toBe("0");
    expect(byTestId("balanca-settled")?.textContent).toContain(messages.settledLabel(1));
    expect(Number(byTestId("balanca-score")?.textContent)).toBeGreaterThanOrEqual(50);

    act(() => byTestId("balanca-finish-button")!.click());
    expect(onRunFinished).toHaveBeenCalledTimes(1);
    const result = onRunFinished.mock.calls[0]![0] as {
      score: number;
      settled: number;
      mistakes: number;
      durationMs: number;
    };
    expect(result.settled).toBe(1);
    expect(result.mistakes).toBe(0);
    expect(result.score).toBeGreaterThanOrEqual(50);
    expect(result.durationMs).toBeGreaterThanOrEqual(3_000);
    expect(byTestId("balanca-finish")?.textContent).toContain(messages.finishManual);
    expect(byTestId("balanca-reward")?.textContent).toContain("Você ganhou 5 faíscas!");
    expect(byTestId("balanca-loss")?.dataset.lossStatus).toBe("waived");
    expect(byTestId("balanca-loss")?.textContent).toContain(messages.lossWaived);
    expect(byTestId("balanca-record-bonus")?.textContent).toContain(
      "Bônus de recorde: 10 faíscas!",
    );
  }, 20_000);

  it("apoio fora do centro desequilibra 3 vezes, encerra, cobra a perda e reinicia", () => {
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
    act(() => byTestId("balanca-start")!.click());
    const arena = byTestId("balanca-arena")!;
    vi.spyOn(arena, "getBoundingClientRect").mockReturnValue({
      x: 0,
      y: 0,
      left: 0,
      top: 0,
      right: 400,
      bottom: 240,
      width: 400,
      height: 240,
      toJSON: () => ({}),
    });
    act(() => {
      arena.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true, clientX: 400 }));
    });
    expect(Number(arena.dataset.fulcrum)).toBeCloseTo(0.7, 3);
    for (let frame = 0; frame < 700 && arena.dataset.status === "playing"; frame += 1) {
      now += 16;
      act(() => pendingFrame!(now));
    }
    expect(arena.dataset.status).toBe("finished");
    expect(arena.dataset.finishReason).toBe("mistakes");
    expect(arena.dataset.mistakes).toBe("3");
    expect(byTestId("balanca-lives")?.dataset.lives).toBe("0");
    expect(onRunFinished).toHaveBeenCalledTimes(1);
    const result = onRunFinished.mock.calls[0]![0] as { mistakes: number };
    expect(result.mistakes).toBe(3);
    expect(byTestId("balanca-finish")?.textContent).toContain(messages.finishMistakes);
    expect(byTestId("balanca-loss")?.dataset.lossStatus).toBe("charged");
    expect(byTestId("balanca-loss")?.textContent).toContain("Perdeu 3 faíscas");

    act(() => byTestId("balanca-again")!.click());
    expect(byTestId("balanca-arena")?.dataset.status).toBe("playing");
    expect(byTestId("balanca-score")?.textContent).toBe("0");
    expect(byTestId("balanca-lives")?.dataset.lives).toBe("3");
    expect(Number(byTestId("balanca-arena")?.dataset.fulcrum)).toBeCloseTo(0, 3);
  }, 20_000);
});
