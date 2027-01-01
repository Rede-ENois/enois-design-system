// @vitest-environment jsdom
import { act } from "react";

import { type Root, createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { defaultMessages } from "../../../messages/default-messages.js";
import type { EcoProps } from "../../../types/domain/games/eco-props.js";

import { Eco } from "./eco.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const messages = defaultMessages.eco;

let host: HTMLDivElement;
let root: Root;

function baseProps(overrides: Partial<EcoProps> = {}): EcoProps {
  return {
    loading: false,
    loadError: false,
    onRetryLoad: vi.fn(),
    goal: 600,
    rewardLabel: "5 faíscas",
    lossPerMistakeLabel: "2 faíscas",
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

function render(props: EcoProps) {
  act(() => root.render(<Eco {...props} />));
}

const byTestId = (id: string) => host.querySelector(`[data-testid="${id}"]`) as HTMLElement | null;
const byPad = (pad: number) => byTestId(`eco-pad-${pad}`)!;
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

describe("view do Eco", () => {
  it("mostra carregando, erro, convite com custo do erro e link de volta", () => {
    render(baseProps({ loading: true }));
    expect(host.textContent).toContain(messages.loading);
    expect(byTestId("eco-board")).toBeNull();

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
    expect(host.textContent).toContain("2 faíscas");
    expect(host.querySelector('a[href="/experiencias"]')?.textContent).toContain(
      messages.backToHub,
    );
    expect(byTestId("eco-lives")?.dataset.lives).toBe("3");
    act(() => byTestId("eco-sound")!.click());
    expect(onToggleSound).toHaveBeenCalledTimes(1);
    act(() => byTestId("eco-start")!.click());
    expect(onRunStarted).toHaveBeenCalledTimes(1);
    expect(byTestId("eco-status")?.dataset.phase).toBe("show");
    expect(byTestId("eco-pad-0")?.hasAttribute("disabled")).toBe(true);
  });

  it("mostra a sequência, aceita a repetição, erra três vezes e exibe recompensa e perda", async () => {
    let now = 1_000;
    vi.spyOn(performance, "now").mockImplementation(() => now);
    let pendingFrame: FrameRequestCallback | null = null;
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
      pendingFrame = callback;
      return 1;
    });
    const onRunFinished = vi.fn();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    render(
      baseProps({
        reward: "granted",
        loss: { status: "charged", amountLabel: "4 faíscas" },
        onRunFinished,
      }),
    );
    act(() => byTestId("eco-start")!.click());

    const sequence: number[] = [];
    for (let guard = 0; guard < 12; guard += 1) {
      now += 1_000;
      act(() => pendingFrame!(now));
      const active = host.querySelector('[data-testid^="eco-pad-"][data-active="true"]');
      if (active && sequence.length < 3) sequence.push(Number(active.getAttribute("data-pad")));
      if (byTestId("eco-status")?.dataset.phase === "input") break;
    }
    expect(sequence).toHaveLength(3);
    expect(byTestId("eco-status")?.dataset.phase).toBe("input");
    expect(byTestId("eco-pad-0")?.hasAttribute("disabled")).toBe(false);

    for (const pad of sequence) {
      act(() => byPad(pad).click());
    }
    expect(byTestId("eco-score")?.textContent).toBe("100");
    expect(byTestId("eco-gain")?.textContent).toContain("+100");
    expect(byTestId("eco-board")?.dataset.phase).toBe("show");

    const wrongPad = (sequence[0]! + 1) % 4;
    for (let error = 0; error < 3; error += 1) {
      for (
        let guard = 0;
        guard < 12 && byTestId("eco-status")?.dataset.phase !== "input";
        guard += 1
      ) {
        now += 1_000;
        act(() => pendingFrame!(now));
      }
      expect(byTestId("eco-status")?.dataset.phase).toBe("input");
      act(() => byPad(wrongPad).click());
      expect(byTestId("eco-lives")?.dataset.lives).toBe(String(2 - error));
    }

    expect(onRunFinished).toHaveBeenCalledTimes(1);
    expect(onRunFinished).toHaveBeenCalledWith(
      expect.objectContaining({ score: 100, completedLevels: 1, mistakes: 3 }),
    );
    expect(byTestId("eco-finish")).not.toBeNull();
    expect(byTestId("eco-final-score")?.textContent).toBe("100");
    expect(byTestId("eco-reward")?.dataset.rewardStatus).toBe("granted");
    expect(byTestId("eco-reward")?.textContent).toContain("Você ganhou 5 faíscas!");
    expect(byTestId("eco-loss")?.dataset.lossStatus).toBe("charged");
    expect(byTestId("eco-loss")?.textContent).toContain("Perdeu 4 faíscas");

    await act(async () => {
      byTestId("eco-share")!.click();
      await Promise.resolve();
    });
    expect(writeText).toHaveBeenCalledWith("Fiz 100 pontos no Eco do Énóis!");
    expect(byTestId("eco-share-status")?.textContent).toContain(messages.shareCopied);

    const onRetryReward = vi.fn();
    render(baseProps({ reward: "error", loss: { status: "error" }, onRetryReward }));
    expect(byTestId("eco-reward")?.textContent).toContain(messages.rewardError);
    act(() => byTestId("eco-reward-retry")!.click());
    expect(onRetryReward).toHaveBeenCalledTimes(1);
    expect(byTestId("eco-loss")?.textContent).toContain(messages.lossError);

    render(baseProps({ reward: "login", loss: { status: "idle" } }));
    expect(byTestId("eco-reward")?.textContent).toContain(messages.rewardLogin);
    expect(byTestId("eco-loss")).toBeNull();
  });

  it("espera a rodada do servidor antes de começar e mostra erro se falhar", async () => {
    let rejectFailing: (error: Error) => void = () => {};
    const failing = new Promise<void>((_resolve, reject) => {
      rejectFailing = reject;
    });
    render(baseProps({ onRunStarted: () => failing }));
    act(() => byTestId("eco-start")!.click());
    await act(async () => {
      rejectFailing(new Error("falhou"));
      await failing.catch(() => undefined);
    });
    expect(byTestId("eco-board")?.dataset.phase).toBe("idle");
    expect(host.textContent).toContain(messages.startError);

    let resolvePending: () => void = () => {};
    const pending = new Promise<void>((resolve) => {
      resolvePending = resolve;
    });
    render(baseProps({ onRunStarted: () => pending }));
    act(() => byTestId("eco-start")!.click());
    expect(byTestId("eco-start")?.textContent).toContain(messages.starting);
    expect(byTestId("eco-start")?.hasAttribute("disabled")).toBe(true);
    expect(byTestId("eco-board")?.dataset.phase).toBe("idle");
    await act(async () => {
      resolvePending();
      await pending;
    });
    expect(byTestId("eco-board")?.dataset.phase).toBe("show");
  });
});
