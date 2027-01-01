// @vitest-environment jsdom
import { act } from "react";

import { type Root, createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { defaultMessages } from "../../../messages/default-messages.js";
import type { GatosProps } from "../../../types/domain/games/gatos-props.js";

import { Gatos } from "./gatos.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const messages = defaultMessages.gatos;

let host: HTMLDivElement;
let root: Root;

function baseProps(overrides: Partial<GatosProps> = {}): GatosProps {
  return {
    loading: false,
    loadError: false,
    onRetryLoad: vi.fn(),
    goal: 600,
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

function render(props: GatosProps) {
  act(() => root.render(<Gatos {...props} />));
}

const byTestId = (id: string) => host.querySelector(`[data-testid="${id}"]`) as HTMLElement | null;
const buttonWith = (text: string) =>
  [...host.querySelectorAll("button")].find((button) => button.textContent?.includes(text));
const pressKey = (key: string) => {
  act(() => {
    window.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
  });
};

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

describe("view do Gatos", () => {
  it("mostra carregando, erro, convite com custo das fugas, gatos e início", () => {
    render(baseProps({ loading: true }));
    expect(host.textContent).toContain(messages.loading);

    const onRetryLoad = vi.fn();
    render(baseProps({ loadError: true, onRetryLoad }));
    expect(host.textContent).toContain(messages.loadError);
    act(() => buttonWith(messages.retry)!.click());
    expect(onRetryLoad).toHaveBeenCalledTimes(1);

    const onRunStarted = vi.fn();
    const onToggleSound = vi.fn();
    render(
      baseProps({
        onRunStarted,
        onToggleSound,
        backHref: "/experiencias",
        bestScore: 420,
      }),
    );
    expect(host.textContent).toContain(messages.title);
    expect(host.textContent).toContain("5 faíscas por partida");
    expect(host.textContent).toContain("1 faísca");
    expect(host.textContent).toContain("Recorde: 420");
    expect(host.querySelector('a[href="/experiencias"]')?.textContent).toContain(
      messages.backToHub,
    );
    expect(byTestId("gatos-start-overlay")).not.toBeNull();
    expect(byTestId("gatos-start-overlay")?.querySelectorAll("svg.gatos-cat")).toHaveLength(7);
    expect(messages.cats).toHaveLength(7);
    for (const cat of messages.cats) {
      expect(cat.lines).toHaveLength(100);
      expect(new Set(cat.lines).size).toBe(100);
      expect(cat.lines.join(" ")).not.toMatch(/[\u{1F300}-\u{1FAFF}]/u);
    }
    act(() => byTestId("gatos-sound")!.click());
    expect(onToggleSound).toHaveBeenCalledTimes(1);

    act(() => byTestId("gatos-start")!.click());
    expect(onRunStarted).toHaveBeenCalledTimes(1);
    const board = byTestId("gatos-board")!;
    expect(board.dataset.status).toBe("playing");
    expect(byTestId("gatos-start-overlay")).toBeNull();
    expect(byTestId("gatos-lives")?.dataset.lives).toBe("3");
    expect(byTestId("gatos-cell")).not.toBeNull();
    expect(host.querySelectorAll('[data-testid="gatos-cell"]')).toHaveLength(150);
    expect(host.querySelectorAll('[data-testid="gatos-cell"][data-active="true"]')).toHaveLength(4);
    const activeCat = Number(board.dataset.activeCat);
    expect(activeCat).toBeGreaterThanOrEqual(0);
    expect(activeCat).toBeLessThan(7);
    expect(byTestId("gatos-cat-name")?.textContent).toBe(messages.cats[activeCat]!.name);
    expect(host.textContent).toContain(messages.cats[activeCat]!.persona);
  });

  it("move, gira, pausa, derruba com balão de fala e encerra com recompensa", () => {
    let now = 1_000;
    vi.spyOn(performance, "now").mockImplementation(() => now);
    const onRunFinished = vi.fn();
    render(
      baseProps({
        reward: "granted",
        recordBonusLabel: "10 faíscas",
        loss: { status: "idle" },
        onRunFinished,
      }),
    );
    act(() => byTestId("gatos-start")!.click());
    const board = byTestId("gatos-board")!;
    const initialCat = Number(board.dataset.activeCat);
    const initialX = Number(board.dataset.activeX);

    act(() => byTestId("gatos-left")!.click());
    expect(Number(board.dataset.activeX)).toBe(initialX - 1);
    act(() => byTestId("gatos-right")!.click());
    expect(Number(board.dataset.activeX)).toBe(initialX);
    act(() => byTestId("gatos-rotate")!.click());
    expect(board.dataset.activeRotation).toBe("1");

    pressKey("ArrowLeft");
    expect(Number(board.dataset.activeX)).toBe(initialX - 1);
    pressKey("ArrowRight");
    expect(Number(board.dataset.activeX)).toBe(initialX);
    pressKey("ArrowUp");
    expect(board.dataset.activeRotation).toBe("2");

    // Espelhar mantém o gato e alterna pelo botão ou pela tecla M.
    expect(board.dataset.activeMirrored).toBe("false");
    act(() => byTestId("gatos-mirror")!.click());
    expect(board.dataset.activeMirrored).toBe("true");
    expect(board.dataset.activeCat).toBe(String(initialCat));
    pressKey("m");
    expect(board.dataset.activeMirrored).toBe("false");

    // Pausa bloqueia controles e o teclado; continuar retoma a peça.
    act(() => byTestId("gatos-pause")!.click());
    expect(byTestId("gatos-pause-overlay")).not.toBeNull();
    expect(board.dataset.paused).toBe("true");
    pressKey(" ");
    expect(board.dataset.score).toBe("0");
    act(() => byTestId("gatos-resume")!.click());
    expect(byTestId("gatos-pause-overlay")).toBeNull();
    expect(board.dataset.paused).toBe("false");

    now += 100;
    pressKey(" ");
    expect(board.dataset.score).toBe("10");
    const nextBoard = byTestId("gatos-board")!;
    expect(Number(nextBoard.dataset.activeCat)).not.toBe(initialCat);
    const bubble = byTestId("gatos-bubble")!;
    expect(bubble.dataset.kind).toBe("cat");
    expect(bubble.dataset.cat).toBe(String(initialCat));
    const copy = messages.cats[initialCat]!;
    expect(bubble.textContent).toContain(copy.name);
    expect(copy.lines.some((line) => bubble.textContent?.includes(line))).toBe(true);
    expect(onRunFinished).not.toHaveBeenCalled();

    // Pausa pelo teclado e encerra pelo overlay.
    pressKey("p");
    expect(byTestId("gatos-pause-overlay")).not.toBeNull();
    act(() => byTestId("gatos-end-now")!.click());
    expect(onRunFinished).toHaveBeenCalledTimes(1);
    expect(onRunFinished).toHaveBeenCalledWith(
      expect.objectContaining({ score: 10, mistakes: 0, finishReason: "manual" }),
    );
    expect(byTestId("gatos-finish")).not.toBeNull();
    expect(byTestId("gatos-final-score")?.textContent).toBe("10");
    expect(byTestId("gatos-reward")?.dataset.rewardStatus).toBe("granted");
    expect(byTestId("gatos-reward")?.textContent).toContain("Você ganhou 5 faíscas!");
    expect(byTestId("gatos-loss")?.dataset.lossStatus).toBe("idle");
    expect(byTestId("gatos-loss")?.textContent).toContain(messages.lossNone);
    expect(byTestId("gatos-record-bonus")?.textContent).toContain(
      messages.recordBonus("10 faíscas"),
    );
    expect(byTestId("gatos-record-bonus")?.textContent).toContain("Bônus de recorde: 10 faíscas!");
    expect(byTestId("gatos-share")).not.toBeNull();

    act(() => byTestId("gatos-again")!.click());
    expect(byTestId("gatos-board")?.dataset.status).toBe("playing");
    expect(byTestId("gatos-board")?.dataset.score).toBe("0");
    expect(byTestId("gatos-finish")).toBeNull();
  });

  it("três fugas do topo encerram com perda das faíscas e reinício", () => {
    const onRunFinished = vi.fn();
    render(
      baseProps({
        reward: "below_goal",
        loss: { status: "charged", amountLabel: "3 faíscas" },
        onRunFinished,
      }),
    );
    act(() => byTestId("gatos-start")!.click());
    let guard = 0;
    while (byTestId("gatos-finish") === null && guard < 150) {
      guard += 1;
      const button = byTestId("gatos-hard-drop") as HTMLButtonElement | null;
      if (!button || button.disabled) break;
      act(() => button.click());
    }
    expect(guard).toBeLessThan(150);
    expect(byTestId("gatos-finish")).not.toBeNull();
    expect(byTestId("gatos-board")?.dataset.status).toBe("finished");
    expect(onRunFinished).toHaveBeenCalledTimes(1);
    expect(onRunFinished).toHaveBeenCalledWith(
      expect.objectContaining({
        mistakes: 3,
        finishReason: "mistakes",
        score: expect.any(Number),
      }),
    );
    const result = onRunFinished.mock.calls[0]![0] as { score: number };
    expect(result.score).toBeGreaterThan(0);
    expect(byTestId("gatos-final-score")?.textContent).toBe(String(result.score));
    expect(byTestId("gatos-finish")?.textContent).toContain(messages.finishMistakes);
    expect(byTestId("gatos-reward")?.dataset.rewardStatus).toBe("below_goal");
    expect(byTestId("gatos-reward")?.textContent).toContain(
      messages.rewardBelowGoal(600 - result.score, 600),
    );
    expect(byTestId("gatos-loss")?.dataset.lossStatus).toBe("charged");
    expect(byTestId("gatos-loss")?.textContent).toContain("Perdeu 3 faíscas");

    act(() => byTestId("gatos-again")!.click());
    expect(byTestId("gatos-board")?.dataset.status).toBe("playing");
    expect(byTestId("gatos-board")?.dataset.score).toBe("0");
    expect(byTestId("gatos-lives")?.dataset.lives).toBe("3");
    expect(byTestId("gatos-finish")).toBeNull();
  });
});
