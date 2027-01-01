// @vitest-environment jsdom
import { act } from "react";

import { type Root, createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { defaultMessages } from "../../../messages/default-messages.js";
import type { PulaProps } from "../../../types/domain/games/pula-props.js";

import { Pula } from "./pula.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const messages = defaultMessages.pula;

let host: HTMLDivElement;
let root: Root;

function baseProps(overrides: Partial<PulaProps> = {}): PulaProps {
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

function render(props: PulaProps) {
  act(() => root.render(<Pula {...props} />));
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

describe("view do Pula", () => {
  it("mostra carregando, erro, convite com custo do tropeço e pula por toque e teclado", () => {
    render(baseProps({ loading: true }));
    expect(host.textContent).toContain(messages.loading);
    expect(byTestId("pula-arena")).toBeNull();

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
    expect(byTestId("pula-lives")?.dataset.lives).toBe("3");
    expect(byTestId("pula-best")?.textContent).toContain("Recorde: 120");
    act(() => byTestId("pula-sound")!.click());
    expect(onToggleSound).toHaveBeenCalledTimes(1);

    act(() => byTestId("pula-start")!.click());
    expect(onRunStarted).toHaveBeenCalledTimes(1);
    const arena = byTestId("pula-arena")!;
    expect(arena.dataset.status).toBe("playing");
    expect(arena.dataset.grounded).toBe("true");
    expect(host.textContent).toContain(messages.tapHint);

    act(() => {
      arena.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }));
    });
    expect(arena.dataset.grounded).toBe("false");
    for (let frame = 0; frame < 6; frame += 1) {
      now += 16;
      act(() => pendingFrame!(now));
    }
    expect(Number(arena.dataset.playerY)).toBeLessThan(0.78);
    for (let frame = 0; frame < 60 && arena.dataset.grounded === "false"; frame += 1) {
      now += 16;
      act(() => pendingFrame!(now));
    }
    expect(arena.dataset.grounded).toBe("true");
    expect(Number(arena.dataset.playerY)).toBeCloseTo(0.78, 3);

    act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: " " }));
    });
    expect(arena.dataset.grounded).toBe("false");
    for (let frame = 0; frame < 60 && arena.dataset.grounded === "false"; frame += 1) {
      now += 16;
      act(() => pendingFrame!(now));
    }
    expect(arena.dataset.grounded).toBe("true");
  });

  it("corre sozinho até tropeçar 3 vezes e mostra fim, perda perdoada e bônus", () => {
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
    act(() => byTestId("pula-start")!.click());
    const arena = byTestId("pula-arena")!;
    expect(arena.dataset.status).toBe("playing");
    for (let frame = 0; frame < 900 && arena.dataset.status === "playing"; frame += 1) {
      now += 16;
      act(() => pendingFrame!(now));
    }
    expect(arena.dataset.status).toBe("finished");
    expect(arena.dataset.finishReason).toBe("mistakes");
    expect(arena.dataset.mistakes).toBe("3");
    expect(onRunFinished).toHaveBeenCalledTimes(1);
    const result = onRunFinished.mock.calls[0]![0] as {
      score: number;
      coins: number;
      mistakes: number;
      durationMs: number;
    };
    expect(result.mistakes).toBe(3);
    expect(result.score).toBeGreaterThanOrEqual(60);
    expect(result.durationMs).toBeGreaterThanOrEqual(6_000);
    expect(byTestId("pula-finish")?.textContent).toContain(messages.finishMistakes);
    expect(byTestId("pula-loss")?.dataset.lossStatus).toBe("waived");
    expect(byTestId("pula-loss")?.textContent).toContain(messages.lossWaived);
    expect(byTestId("pula-record-bonus")?.textContent).toContain("Bônus de recorde: 10 faíscas!");
  }, 20_000);

  it("encerra no botão, mostra recompensa e perda cobrada e reinicia zerado", () => {
    const now = 1_000;
    vi.spyOn(performance, "now").mockImplementation(() => now);
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const onRunFinished = vi.fn();
    render(
      baseProps({
        reward: "granted",
        loss: { status: "charged", amountLabel: "1 faísca" },
        onRunFinished,
      }),
    );
    act(() => byTestId("pula-start")!.click());
    const arena = byTestId("pula-arena")!;
    act(() => {
      arena.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }));
    });
    expect(arena.dataset.grounded).toBe("false");
    act(() => byTestId("pula-finish-button")!.click());
    expect(onRunFinished).toHaveBeenCalledTimes(1);
    const result = onRunFinished.mock.calls[0]![0] as {
      score: number;
      coins: number;
      mistakes: number;
      durationMs: number;
    };
    expect(result).toEqual({ score: 0, coins: 0, mistakes: 0, durationMs: 0 });
    expect(byTestId("pula-finish")?.textContent).toContain(messages.finishManual);
    expect(byTestId("pula-reward")?.dataset.rewardStatus).toBe("granted");
    expect(byTestId("pula-reward")?.textContent).toContain("Você ganhou 5 faíscas!");
    expect(byTestId("pula-loss")?.dataset.lossStatus).toBe("charged");
    expect(byTestId("pula-loss")?.textContent).toContain("Perdeu 1 faísca");

    act(() => byTestId("pula-again")!.click());
    expect(byTestId("pula-arena")?.dataset.status).toBe("playing");
    expect(byTestId("pula-score")?.textContent).toBe("0");
    expect(byTestId("pula-lives")?.dataset.lives).toBe("3");
  });
});
