// @vitest-environment jsdom
import { act } from "react";

import { type Root, createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { defaultMessages } from "../../../messages/default-messages.js";
import type { AnzolProps } from "../../../types/domain/games/anzol-props.js";

import { Anzol } from "./anzol.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const messages = defaultMessages.anzol;

let host: HTMLDivElement;
let root: Root;

function baseProps(overrides: Partial<AnzolProps> = {}): AnzolProps {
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

function render(props: AnzolProps) {
  act(() => root.render(<Anzol {...props} />));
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

describe("view do Anzol", () => {
  it("mostra carregando, erro, convite com custo do erro e controles", () => {
    render(baseProps({ loading: true }));
    expect(host.textContent).toContain(messages.loading);
    expect(byTestId("anzol-board")).toBeNull();

    const onRetryLoad = vi.fn();
    render(baseProps({ loadError: true, onRetryLoad }));
    expect(host.textContent).toContain(messages.loadError);
    act(() => buttonWith(messages.retry)!.click());
    expect(onRetryLoad).toHaveBeenCalledTimes(1);

    const onRunStarted = vi.fn();
    const onToggleSound = vi.fn();
    render(baseProps({ onRunStarted, onToggleSound, backHref: "/experiencias" }));
    expect(host.textContent).toContain(messages.title);
    expect(host.textContent).toContain("5 faíscas por partida");
    expect(host.textContent).toContain("1 faísca");
    expect(host.querySelector('a[href="/experiencias"]')?.textContent).toContain(
      messages.backToHub,
    );
    expect(byTestId("anzol-lives")?.dataset.lives).toBe("3");
    act(() => byTestId("anzol-sound")!.click());
    expect(onToggleSound).toHaveBeenCalledTimes(1);
    act(() => byTestId("anzol-start")!.click());
    expect(onRunStarted).toHaveBeenCalledTimes(1);
    expect(byTestId("anzol-board")?.dataset.status).toBe("playing");
  });

  it("fisga um peixe perfeito, erra três vezes e mostra resumo, recompensa e perda", () => {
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
    act(() => byTestId("anzol-start")!.click());
    const board = byTestId("anzol-board")!;

    now = 1_350;
    act(() => pendingFrame!(now));
    const entity = host.querySelector('[data-testid="anzol-entity"]') as HTMLElement | null;
    expect(entity).not.toBeNull();
    expect(entity!.dataset.species).toBe("common");
    expect(Number.parseFloat(entity!.style.getPropertyValue("--anzol-x"))).toBeCloseTo(112, 5);

    for (let frame = 0; frame < 20; frame += 1) {
      now += 120;
      act(() => pendingFrame!(now));
    }
    const nearHook = host.querySelector('[data-testid="anzol-entity"]') as HTMLElement | null;
    expect(Number.parseFloat(nearHook!.style.getPropertyValue("--anzol-x"))).toBeCloseTo(49.6, 1);

    act(() => {
      board.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }));
    });
    expect(byTestId("anzol-score")?.textContent).toBe("150");
    expect(byTestId("anzol-board")?.dataset.status).toBe("playing");

    act(() => {
      board.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }));
    });
    expect(byTestId("anzol-lives")?.dataset.lives).toBe("2");
    act(() => {
      board.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }));
    });
    expect(byTestId("anzol-lives")?.dataset.lives).toBe("1");
    act(() => {
      board.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }));
    });

    expect(onRunFinished).toHaveBeenCalledTimes(1);
    expect(onRunFinished).toHaveBeenCalledWith(
      expect.objectContaining({
        score: 150,
        caught: 1,
        perfects: 1,
        mistakes: 3,
        durationMs: 2_750,
      }),
    );
    expect(byTestId("anzol-board")?.dataset.status).toBe("finished");
    expect(byTestId("anzol-finish")).not.toBeNull();
    expect(byTestId("anzol-final-score")?.textContent).toBe("150");
    expect(byTestId("anzol-reward")?.dataset.rewardStatus).toBe("granted");
    expect(byTestId("anzol-reward")?.textContent).toContain("Você ganhou 5 faíscas!");
    expect(byTestId("anzol-loss")?.dataset.lossStatus).toBe("charged");
    expect(byTestId("anzol-loss")?.textContent).toContain("Perdeu 3 faíscas");

    act(() => byTestId("anzol-again")!.click());
    expect(byTestId("anzol-board")?.dataset.status).toBe("playing");
    expect(byTestId("anzol-score")?.textContent).toBe("0");
    expect(byTestId("anzol-lives")?.dataset.lives).toBe("3");
  });
});
