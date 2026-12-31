// @vitest-environment jsdom
import { act } from "react";

import { type Root, createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { defaultMessages } from "../../../messages/default-messages.js";
import type { NaMoscaProps } from "../../../types/domain/games/na-mosca-props.js";

import { NaMosca } from "./na-mosca.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const messages = defaultMessages.naMosca;

let host: HTMLDivElement;
let root: Root;

function baseProps(overrides: Partial<NaMoscaProps> = {}): NaMoscaProps {
  return {
    loading: false,
    loadError: false,
    onRetryLoad: vi.fn(),
    goal: 1000,
    rewardLabel: "0,5 faísca",
    bestScore: 0,
    soundEnabled: true,
    reward: "idle",
    loginHref: "/entrar",
    onToggleSound: vi.fn(),
    onRunStarted: vi.fn(),
    onRunFinished: vi.fn(),
    onRetryReward: vi.fn(),
    ...overrides,
  };
}

function render(props: NaMoscaProps) {
  act(() => root.render(<NaMosca {...props} />));
}

const byTestId = (id: string) => host.querySelector(`[data-testid="${id}"]`) as HTMLElement | null;
const buttonWith = (text: string) =>
  [...host.querySelectorAll("button")].find((button) => button.textContent?.includes(text));

function stubArenaRect(arena: HTMLElement) {
  arena.getBoundingClientRect = () =>
    ({
      x: 0,
      y: 0,
      left: 0,
      top: 0,
      right: 500,
      bottom: 500,
      width: 500,
      height: 500,
      toJSON: () => ({}),
    }) as DOMRect;
}

function swatFly(arena: HTMLElement) {
  const fly = byTestId("na-mosca-fly")!;
  const x = Number.parseFloat(fly.style.getPropertyValue("--na-mosca-x"));
  const y = Number.parseFloat(fly.style.getPropertyValue("--na-mosca-y"));
  act(() => {
    arena.dispatchEvent(
      new MouseEvent("pointerdown", {
        bubbles: true,
        clientX: (x / 100) * 500,
        clientY: (y / 100) * 500,
      }),
    );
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

describe("view do Na Mosca", () => {
  it("mostra carregando, erro com tentar de novo e o convite para jogar", () => {
    render(baseProps({ loading: true }));
    expect(host.textContent).toContain(messages.loading);
    expect(byTestId("na-mosca-arena")).toBeNull();

    const onRetryLoad = vi.fn();
    render(baseProps({ loadError: true, onRetryLoad }));
    expect(host.textContent).toContain(messages.loadError);
    act(() => buttonWith(messages.retry)!.click());
    expect(onRetryLoad).toHaveBeenCalledTimes(1);

    const onRunStarted = vi.fn();
    const onToggleSound = vi.fn();
    render(baseProps({ onRunStarted, onToggleSound }));
    expect(host.textContent).toContain(messages.title);
    expect(host.textContent).toContain("0,5 faísca");
    expect(byTestId("na-mosca-arena")?.dataset.status).toBe("idle");
    act(() => byTestId("na-mosca-sound")!.click());
    expect(onToggleSound).toHaveBeenCalledTimes(1);
    act(() => byTestId("na-mosca-start")!.click());
    expect(onRunStarted).toHaveBeenCalledTimes(1);
    expect(byTestId("na-mosca-arena")?.dataset.status).toBe("playing");
    expect(byTestId("na-mosca-fly")?.dataset.kind).toBe("fly");
    expect(byTestId("na-mosca-lives")?.dataset.lives).toBe("3");
  });

  it("acertar a mosca soma pontos e o segundo acerto mostra o combo", () => {
    vi.spyOn(performance, "now").mockReturnValue(1_000);
    render(baseProps());
    act(() => byTestId("na-mosca-start")!.click());
    const arena = byTestId("na-mosca-arena")!;
    stubArenaRect(arena);
    expect(byTestId("na-mosca-score")?.textContent).toBe("0");

    swatFly(arena);
    const firstScore = Number(byTestId("na-mosca-score")?.textContent);
    expect(firstScore).toBeGreaterThan(100);
    expect(byTestId("na-mosca-combo")).toBeNull();

    swatFly(arena);
    const secondScore = Number(byTestId("na-mosca-score")?.textContent);
    expect(secondScore).toBeGreaterThan(firstScore);
    expect(byTestId("na-mosca-combo")?.textContent).toContain("×2");
  });

  it("ao terminar mostra o resumo, a recompensa e deixa jogar de novo", () => {
    let now = 1_000;
    vi.spyOn(performance, "now").mockImplementation(() => now);
    let pendingFrame: FrameRequestCallback | null = null;
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
      pendingFrame = callback;
      return 1;
    });
    const onRunFinished = vi.fn();
    const onRunStarted = vi.fn();
    render(baseProps({ reward: "granted", onRunFinished, onRunStarted }));
    act(() => byTestId("na-mosca-start")!.click());
    expect(pendingFrame).not.toBeNull();

    for (let escape = 0; escape < 3; escape += 1) {
      now += 5_000;
      act(() => pendingFrame!(now));
      if (escape === 0) expect(byTestId("na-mosca-lives")?.dataset.lives).toBe("2");
    }
    expect(onRunFinished).toHaveBeenCalledTimes(1);
    expect(onRunFinished).toHaveBeenCalledWith(
      expect.objectContaining({ score: 0, durationMs: 15_000, hits: 0, escaped: 3 }),
    );
    expect(byTestId("na-mosca-arena")?.dataset.status).toBe("finished");
    expect(byTestId("na-mosca-finish")).not.toBeNull();
    expect(byTestId("na-mosca-reward")?.textContent).toContain("0,5 faísca");
    expect(byTestId("na-mosca-reward")?.dataset.rewardStatus).toBe("granted");

    act(() => byTestId("na-mosca-again")!.click());
    expect(onRunStarted).toHaveBeenCalledTimes(2);
    expect(byTestId("na-mosca-arena")?.dataset.status).toBe("playing");
    expect(byTestId("na-mosca-score")?.textContent).toBe("0");
  });

  it("mostra erro de recompensa com tentar de novo e o estado de login", () => {
    let now = 1_000;
    vi.spyOn(performance, "now").mockImplementation(() => now);
    let pendingFrame: FrameRequestCallback | null = null;
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
      pendingFrame = callback;
      return 1;
    });
    const onRetryReward = vi.fn();
    render(baseProps({ reward: "error", onRetryReward }));
    act(() => byTestId("na-mosca-start")!.click());
    for (let escape = 0; escape < 3; escape += 1) {
      now += 5_000;
      act(() => pendingFrame!(now));
    }
    expect(byTestId("na-mosca-reward")?.dataset.rewardStatus).toBe("error");
    expect(byTestId("na-mosca-reward")?.textContent).toContain(messages.rewardError);
    act(() => byTestId("na-mosca-reward-retry")!.click());
    expect(onRetryReward).toHaveBeenCalledTimes(1);

    render(baseProps({ reward: "login" }));
    const reward = byTestId("na-mosca-reward");
    expect(reward?.textContent).toContain(messages.rewardLogin);
    expect(reward?.querySelector("a")?.getAttribute("href")).toBe("/entrar");
  });
});
