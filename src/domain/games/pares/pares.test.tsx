// @vitest-environment jsdom
import { act } from "react";

import { type Root, createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PARES_PREVIEW_MS } from "../../../lib/games/pares.js";
import { defaultMessages } from "../../../messages/default-messages.js";
import type { ParesProps } from "../../../types/domain/games/pares-props.js";

import { Pares } from "./pares.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const messages = defaultMessages.pares;

let host: HTMLDivElement;
let root: Root;

function baseProps(overrides: Partial<ParesProps> = {}): ParesProps {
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

function render(props: ParesProps) {
  act(() => root.render(<Pares {...props} />));
}

const byTestId = (id: string) => host.querySelector(`[data-testid="${id}"]`) as HTMLElement | null;
const cards = () => [...host.querySelectorAll<HTMLButtonElement>('[data-testid="pares-card"]')];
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

describe("view do Pares", () => {
  it("mostra carregando, erro, convite com custo do erro e prévia de 5 segundos", () => {
    render(baseProps({ loading: true }));
    expect(host.textContent).toContain(messages.loading);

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
    act(() => byTestId("pares-sound")!.click());
    expect(onToggleSound).toHaveBeenCalledTimes(1);
    act(() => byTestId("pares-start")!.click());
    expect(onRunStarted).toHaveBeenCalledTimes(1);
    expect(byTestId("pares-board")?.dataset.status).toBe("playing");
    expect(byTestId("pares-board")?.dataset.preview).toBe("true");
    expect(byTestId("pares-preview")?.textContent).toContain("Memorize as cartas: 5 segundos");
    expect(byTestId("pares-lives")?.dataset.lives).toBe("3");
    expect(cards()).toHaveLength(16);
    expect(cards()[0]?.getAttribute("data-state")).toBe("flipped");
    expect(cards()[0]?.disabled).toBe(true);
    act(() => cards()[0]!.click());
    expect(byTestId("pares-board")?.dataset.preview).toBe("true");
    expect(byTestId("pares-score")?.textContent).toBe("0");
  });

  it("encontra os oito pares em sequência, completa com bônus e mostra recompensa", () => {
    let now = 1_000;
    vi.spyOn(performance, "now").mockImplementation(() => now);
    let pendingFrame: FrameRequestCallback | null = null;
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
      pendingFrame = callback;
      return 1;
    });
    const onRunFinished = vi.fn();
    render(baseProps({ reward: "granted", onRunFinished }));
    act(() => byTestId("pares-start")!.click());
    expect(byTestId("pares-board")?.dataset.preview).toBe("true");
    now += PARES_PREVIEW_MS;
    act(() => pendingFrame!(now));
    expect(byTestId("pares-board")?.dataset.preview).toBe("false");
    expect(byTestId("pares-preview")).toBeNull();
    expect(cards()[0]?.getAttribute("data-state")).toBe("hidden");
    const symbols = cards().map((card) => card.getAttribute("data-symbol") ?? "");
    const indexesBySymbol = new Map<string, number[]>();
    symbols.forEach((symbol, index) => {
      indexesBySymbol.set(symbol, [...(indexesBySymbol.get(symbol) ?? []), index]);
    });
    for (const indexes of indexesBySymbol.values()) {
      for (const index of indexes) {
        act(() => cards()[index]!.click());
      }
    }
    expect(onRunFinished).toHaveBeenCalledTimes(1);
    expect(onRunFinished).toHaveBeenCalledWith(
      expect.objectContaining({ pairsFound: 8, mistakes: 0, score: 1_560, bestCombo: 8 }),
    );
    expect(byTestId("pares-finish")).not.toBeNull();
    expect(byTestId("pares-final-score")?.textContent).toBe("1560");
    expect(byTestId("pares-reward")?.textContent).toContain("Você ganhou 5 faíscas!");
    act(() => byTestId("pares-again")!.click());
    expect(byTestId("pares-board")?.dataset.status).toBe("playing");
    expect(byTestId("pares-board")?.dataset.preview).toBe("true");
    expect(byTestId("pares-score")?.textContent).toBe("0");
  });

  it("erra três pares, mostra perda e encerra com resumo", () => {
    let now = 1_000;
    vi.spyOn(performance, "now").mockImplementation(() => now);
    let pendingFrame: FrameRequestCallback | null = null;
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
      pendingFrame = callback;
      return 1;
    });
    const onRunFinished = vi.fn();
    render(
      baseProps({
        reward: "below_goal",
        loss: { status: "charged", amountLabel: "3 faíscas" },
        onRunFinished,
      }),
    );
    act(() => byTestId("pares-start")!.click());
    now += PARES_PREVIEW_MS + 1;
    act(() => pendingFrame!(now));
    expect(byTestId("pares-board")?.dataset.preview).toBe("false");
    const hidden = cards();
    const firstSymbol = hidden[0]!.getAttribute("data-symbol");
    const a = hidden.findIndex((card) => card.getAttribute("data-symbol") === firstSymbol);
    const b = hidden.findIndex((card) => card.getAttribute("data-symbol") !== firstSymbol);
    for (let error = 1; error <= 3; error += 1) {
      now += 1_000;
      if (error > 1) {
        // O par anterior escondeu depois de 1 s: roda um frame para limpar o tabuleiro.
        act(() => pendingFrame!(now));
      }
      act(() => cards()[a]!.click());
      act(() => cards()[b]!.click());
      expect(byTestId("pares-board")?.dataset.mistakes).toBe(String(error));
      expect(byTestId("pares-lives")?.dataset.lives).toBe(String(3 - error));
    }
    expect(onRunFinished).toHaveBeenCalledTimes(1);
    expect(onRunFinished).toHaveBeenCalledWith(
      expect.objectContaining({ score: 0, pairsFound: 0, mistakes: 3 }),
    );
    expect(byTestId("pares-finish")).not.toBeNull();
    expect(byTestId("pares-loss")?.dataset.lossStatus).toBe("charged");
    expect(byTestId("pares-loss")?.textContent).toContain("Perdeu 3 faíscas");
    expect(byTestId("pares-reward")?.textContent).toContain(messages.rewardBelowGoal(600, 600));
  });
});
