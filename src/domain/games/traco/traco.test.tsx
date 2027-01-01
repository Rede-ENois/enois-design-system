// @vitest-environment jsdom
import { act } from "react";

import { type Root, createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { defaultMessages } from "../../../messages/default-messages.js";
import type { TracoProps } from "../../../types/domain/games/traco-props.js";

import { Traco } from "./traco.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const messages = defaultMessages.traco;

let host: HTMLDivElement;
let root: Root;

function baseProps(overrides: Partial<TracoProps> = {}): TracoProps {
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

function render(props: TracoProps) {
  act(() => root.render(<Traco {...props} />));
}

const byTestId = (id: string) => host.querySelector(`[data-testid="${id}"]`) as HTMLElement | null;
const buttonWith = (text: string) =>
  [...host.querySelectorAll("button")].find((button) => button.textContent?.includes(text));

const RECT = {
  x: 0,
  y: 0,
  left: 0,
  top: 0,
  right: 360,
  bottom: 360,
  width: 360,
  height: 360,
  toJSON: () => ({}),
} as const;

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

describe("view do Traço", () => {
  it("mostra carregando, erro, convite com custo da bola perdida e desenha a rampa até a cesta", () => {
    render(baseProps({ loading: true }));
    expect(host.textContent).toContain(messages.loading);
    expect(byTestId("traco-arena")).toBeNull();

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
    expect(byTestId("traco-lives")?.dataset.lives).toBe("3");
    expect(byTestId("traco-best")?.textContent).toContain("Recorde: 120");
    act(() => byTestId("traco-sound")!.click());
    expect(onToggleSound).toHaveBeenCalledTimes(1);

    act(() => byTestId("traco-start")!.click());
    expect(onRunStarted).toHaveBeenCalledTimes(1);
    const arena = byTestId("traco-arena")!;
    expect(arena.dataset.status).toBe("playing");
    expect(arena.dataset.flying).toBe("false");
    expect(arena.dataset.cupX).toBe("0.7800");
    expect(byTestId("traco-room")?.textContent).toContain(messages.roomLabel(1));
    expect(byTestId("traco-launch")?.hasAttribute("disabled")).toBe(true);
    vi.spyOn(arena, "getBoundingClientRect").mockReturnValue({ ...RECT });

    const startX = Number(arena.dataset.startX);
    const startY = Number(arena.dataset.startY);
    const cupX = Number(arena.dataset.cupX);
    const cupY = Number(arena.dataset.cupY);
    act(() => {
      arena.dispatchEvent(
        new MouseEvent("pointerdown", {
          bubbles: true,
          clientX: (startX - 0.025) * 360,
          clientY: (startY + 0.045) * 360,
        }),
      );
      arena.dispatchEvent(
        new MouseEvent("pointermove", {
          bubbles: true,
          clientX: (cupX - 0.035) * 360,
          clientY: (cupY - 0.03) * 360,
        }),
      );
      arena.dispatchEvent(new MouseEvent("pointerup", { bubbles: true }));
    });
    expect(Number(arena.dataset.strokePoints)).toBeGreaterThanOrEqual(2);
    expect(byTestId("traco-launch")?.hasAttribute("disabled")).toBe(false);

    act(() => byTestId("traco-launch")!.click());
    expect(arena.dataset.flying).toBe("true");
    for (let frame = 0; frame < 300 && arena.dataset.rooms === "0"; frame += 1) {
      now += 16;
      act(() => pendingFrame!(now));
    }
    expect(arena.dataset.rooms).toBe("1");
    expect(arena.dataset.flying).toBe("false");
    expect(arena.dataset.strokePoints).toBe("0");
    expect(byTestId("traco-score")?.textContent).toBe("200");
    expect(byTestId("traco-room")?.textContent).toContain(messages.roomLabel(2));
  });

  it("apaga o traço com Delete, solta com Espaço, erra uma bola, encerra e mostra recompensa e perda", () => {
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
        loss: { status: "charged", amountLabel: "1 faísca" },
        onRunFinished,
      }),
    );
    act(() => byTestId("traco-start")!.click());
    const arena = byTestId("traco-arena")!;
    vi.spyOn(arena, "getBoundingClientRect").mockReturnValue({ ...RECT });
    const startX = Number(arena.dataset.startX);
    const startY = Number(arena.dataset.startY);
    const drawTinyLine = () => {
      act(() => {
        arena.dispatchEvent(
          new MouseEvent("pointerdown", {
            bubbles: true,
            clientX: startX * 360,
            clientY: (startY + 0.04) * 360,
          }),
        );
        arena.dispatchEvent(
          new MouseEvent("pointermove", {
            bubbles: true,
            clientX: (startX + 0.04) * 360,
            clientY: (startY + 0.04) * 360,
          }),
        );
        arena.dispatchEvent(new MouseEvent("pointerup", { bubbles: true }));
      });
    };
    drawTinyLine();
    expect(Number(arena.dataset.strokePoints)).toBeGreaterThanOrEqual(2);
    act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "Delete" }));
    });
    expect(arena.dataset.strokePoints).toBe("0");
    act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: " " }));
    });
    expect(arena.dataset.flying).toBe("false");

    drawTinyLine();
    act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: " " }));
    });
    expect(arena.dataset.flying).toBe("true");
    for (let frame = 0; frame < 500 && arena.dataset.mistakes === "0"; frame += 1) {
      now += 16;
      act(() => pendingFrame!(now));
    }
    expect(arena.dataset.mistakes).toBe("1");
    expect(byTestId("traco-lives")?.dataset.lives).toBe("2");
    expect(byTestId("traco-score")?.textContent).toBe("0");
    expect(arena.dataset.flying).toBe("false");
    expect(arena.dataset.strokePoints).toBe("0");

    act(() => byTestId("traco-finish-button")!.click());
    expect(onRunFinished).toHaveBeenCalledTimes(1);
    const result = onRunFinished.mock.calls[0]![0] as {
      score: number;
      rooms: number;
      mistakes: number;
      durationMs: number;
    };
    expect(result.score).toBe(0);
    expect(result.rooms).toBe(0);
    expect(result.mistakes).toBe(1);
    expect(result.durationMs).toBeGreaterThanOrEqual(900);
    expect(byTestId("traco-finish")?.textContent).toContain(messages.finishManual);
    expect(byTestId("traco-reward")?.textContent).toContain("Você ganhou 5 faíscas!");
    expect(byTestId("traco-loss")?.dataset.lossStatus).toBe("charged");
    expect(byTestId("traco-loss")?.textContent).toContain("Perdeu 1 faísca");

    act(() => byTestId("traco-again")!.click());
    expect(byTestId("traco-arena")?.dataset.status).toBe("playing");
    expect(byTestId("traco-score")?.textContent).toBe("0");
    expect(byTestId("traco-lives")?.dataset.lives).toBe("3");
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
    act(() => byTestId("traco-start")!.click());
    const arena = byTestId("traco-arena")!;
    for (let frame = 0; frame < 650 && arena.dataset.status === "playing"; frame += 1) {
      now += 100;
      act(() => pendingFrame!(now));
    }
    expect(onRunFinished).toHaveBeenCalledTimes(1);
    const result = onRunFinished.mock.calls[0]![0] as { durationMs: number };
    expect(result.durationMs).toBe(60_000);
    expect(byTestId("traco-finish")?.textContent).toContain(messages.finishTime);
    expect(byTestId("traco-loss")?.dataset.lossStatus).toBe("waived");
    expect(byTestId("traco-loss")?.textContent).toContain(messages.lossWaived);
    expect(byTestId("traco-record-bonus")?.textContent).toContain("Bônus de recorde: 10 faíscas!");
  }, 20_000);
});
