// @vitest-environment jsdom
import { act } from "react";

import { type Root, createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { defaultMessages } from "../../../messages/default-messages.js";
import type { CestaProps } from "../../../types/domain/games/cesta-props.js";

import { Cesta } from "./cesta.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const messages = defaultMessages.cesta;

let host: HTMLDivElement;
let root: Root;

function baseProps(overrides: Partial<CestaProps> = {}): CestaProps {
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

function render(props: CestaProps) {
  act(() => root.render(<Cesta {...props} />));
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

describe("view do Cesta", () => {
  it("mostra carregando, erro, convite com custo da bola perdida e encesta com arrasto", () => {
    render(baseProps({ loading: true }));
    expect(host.textContent).toContain(messages.loading);
    expect(byTestId("cesta-arena")).toBeNull();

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
    expect(byTestId("cesta-lives")?.dataset.lives).toBe("3");
    expect(byTestId("cesta-best")?.textContent).toContain("Recorde: 120");
    act(() => byTestId("cesta-sound")!.click());
    expect(onToggleSound).toHaveBeenCalledTimes(1);

    act(() => byTestId("cesta-start")!.click());
    expect(onRunStarted).toHaveBeenCalledTimes(1);
    const arena = byTestId("cesta-arena")!;
    expect(arena.dataset.status).toBe("playing");
    expect(byTestId("cesta-rim")).not.toBeNull();
    expect(host.querySelectorAll('[data-testid="cesta-aim-dot"]').length).toBeGreaterThan(3);

    vi.spyOn(arena, "getBoundingClientRect").mockReturnValue({
      x: 0,
      y: 0,
      left: 0,
      top: 0,
      right: 360,
      bottom: 360,
      width: 360,
      height: 360,
      toJSON: () => ({}),
    });
    // Arrasto para trás com a mira padrão (70° e força ~0,293): bola sai de (0,24; 0,78).
    act(() => {
      arena.dispatchEvent(
        new MouseEvent("pointerdown", { bubbles: true, clientX: 86.4, clientY: 280.8 }),
      );
      arena.dispatchEvent(
        new MouseEvent("pointermove", { bubbles: true, clientX: 70.2, clientY: 325.4 }),
      );
    });
    expect(Number(arena.dataset.aimPower)).toBeCloseTo(0.293, 2);
    act(() => {
      arena.dispatchEvent(new MouseEvent("pointerup", { bubbles: true }));
    });
    expect(arena.dataset.flying).toBe("true");

    for (let frame = 0; frame < 120 && arena.dataset.baskets === "0"; frame += 1) {
      now += 16;
      act(() => pendingFrame!(now));
    }
    expect(arena.dataset.baskets).toBe("1");
    expect(arena.dataset.swishes).toBe("1");
    expect(byTestId("cesta-score")?.textContent).toBe("200");
    expect(byTestId("cesta-baskets")?.textContent).toContain(messages.basketsLabel(1));
    expect(arena.dataset.flying).toBe("false");
    expect(byTestId("cesta-lives")?.dataset.lives).toBe("3");
  });

  it("ajusta mira e força pelo teclado, arremessa com Espaço, encerra e mostra recompensa e perda", () => {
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
    act(() => byTestId("cesta-start")!.click());
    const arena = byTestId("cesta-arena")!;
    const initialPower = Number(arena.dataset.aimPower);
    act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp" }));
    });
    expect(Number(arena.dataset.aimPower)).toBeGreaterThan(initialPower);
    act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown" }));
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown" }));
    });
    expect(Number(arena.dataset.aimPower)).toBeLessThan(initialPower);
    act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: " " }));
    });
    expect(arena.dataset.flying).toBe("true");

    act(() => byTestId("cesta-finish-button")!.click());
    expect(onRunFinished).toHaveBeenCalledTimes(1);
    const result = onRunFinished.mock.calls[0]![0] as {
      score: number;
      baskets: number;
      swishes: number;
      mistakes: number;
      durationMs: number;
    };
    expect(result).toEqual({ score: 0, baskets: 0, swishes: 0, mistakes: 0, durationMs: 0 });
    expect(byTestId("cesta-finish")?.textContent).toContain(messages.finishManual);
    expect(byTestId("cesta-reward")?.textContent).toContain("Você ganhou 5 faíscas!");
    expect(byTestId("cesta-loss")?.dataset.lossStatus).toBe("charged");
    expect(byTestId("cesta-loss")?.textContent).toContain("Perdeu 1 faísca");

    act(() => byTestId("cesta-again")!.click());
    expect(byTestId("cesta-arena")?.dataset.status).toBe("playing");
    expect(byTestId("cesta-score")?.textContent).toBe("0");
    expect(byTestId("cesta-lives")?.dataset.lives).toBe("3");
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
    act(() => byTestId("cesta-start")!.click());
    const arena = byTestId("cesta-arena")!;
    for (let frame = 0; frame < 650 && arena.dataset.status === "playing"; frame += 1) {
      now += 100;
      act(() => pendingFrame!(now));
    }
    expect(onRunFinished).toHaveBeenCalledTimes(1);
    const result = onRunFinished.mock.calls[0]![0] as { durationMs: number };
    expect(result.durationMs).toBe(60_000);
    expect(byTestId("cesta-finish")?.textContent).toContain(messages.finishTime);
    expect(byTestId("cesta-loss")?.dataset.lossStatus).toBe("waived");
    expect(byTestId("cesta-loss")?.textContent).toContain(messages.lossWaived);
    expect(byTestId("cesta-record-bonus")?.textContent).toContain("Bônus de recorde: 10 faíscas!");
  }, 20_000);
});
