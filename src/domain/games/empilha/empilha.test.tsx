// @vitest-environment jsdom
import { act } from "react";

import { type Root, createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { defaultMessages } from "../../../messages/default-messages.js";
import type { EmpilhaProps } from "../../../types/domain/games/empilha-props.js";

import { Empilha } from "./empilha.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const messages = defaultMessages.empilha;

let host: HTMLDivElement;
let root: Root;

function baseProps(overrides: Partial<EmpilhaProps> = {}): EmpilhaProps {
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

function render(props: EmpilhaProps) {
  act(() => root.render(<Empilha {...props} />));
}

const byTestId = (id: string) => host.querySelector(`[data-testid="${id}"]`) as HTMLElement | null;
const buttonWith = (text: string) =>
  [...host.querySelectorAll("button")].find((button) => button.textContent?.includes(text));

function dropByPointer() {
  act(() => {
    byTestId("empilha-board")!.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }));
  });
}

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

describe("view do Empilha", () => {
  it("mostra carregando, erro, convite com custo do erro e controles", () => {
    render(baseProps({ loading: true }));
    expect(host.textContent).toContain(messages.loading);
    expect(byTestId("empilha-board")).toBeNull();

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
    expect(byTestId("empilha-lives")?.dataset.lives).toBe("3");
    act(() => byTestId("empilha-sound")!.click());
    expect(onToggleSound).toHaveBeenCalledTimes(1);
    act(() => byTestId("empilha-start")!.click());
    expect(onRunStarted).toHaveBeenCalledTimes(1);
    expect(byTestId("empilha-board")?.dataset.status).toBe("playing");
    expect(byTestId("empilha-moving")).not.toBeNull();
  });

  it("solta blocos, perde vidas ao cair fora e mostra resumo, recompensa e perda", () => {
    vi.spyOn(performance, "now").mockReturnValue(1_000);
    const onRunFinished = vi.fn();
    render(
      baseProps({
        reward: "granted",
        loss: { status: "charged", amountLabel: "3 faíscas" },
        onRunFinished,
      }),
    );
    act(() => byTestId("empilha-start")!.click());
    vi.spyOn(performance, "now").mockReturnValue(3_500);

    dropByPointer();
    const placedScore = Number(byTestId("empilha-score")?.textContent);
    expect(placedScore).toBeGreaterThan(0);
    expect(byTestId("empilha-board")?.dataset.status).toBe("playing");

    dropByPointer();
    expect(byTestId("empilha-lives")?.dataset.lives).toBe("2");
    dropByPointer();
    expect(byTestId("empilha-lives")?.dataset.lives).toBe("1");
    dropByPointer();

    expect(onRunFinished).toHaveBeenCalledTimes(1);
    expect(onRunFinished).toHaveBeenCalledWith(
      expect.objectContaining({ score: placedScore, placed: 1, mistakes: 3, durationMs: 2_500 }),
    );
    expect(byTestId("empilha-board")?.dataset.status).toBe("finished");
    expect(byTestId("empilha-finish")).not.toBeNull();
    expect(byTestId("empilha-final-score")?.textContent).toBe(String(placedScore));
    expect(byTestId("empilha-reward")?.dataset.rewardStatus).toBe("granted");
    expect(byTestId("empilha-reward")?.textContent).toContain("Você ganhou 5 faíscas!");
    expect(byTestId("empilha-loss")?.dataset.lossStatus).toBe("charged");
    expect(byTestId("empilha-loss")?.textContent).toContain("Perdeu 3 faíscas");

    act(() => byTestId("empilha-again")!.click());
    expect(byTestId("empilha-board")?.dataset.status).toBe("playing");
    expect(byTestId("empilha-score")?.textContent).toBe("0");
    expect(byTestId("empilha-lives")?.dataset.lives).toBe("3");
  });
});
