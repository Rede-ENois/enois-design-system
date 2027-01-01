// @vitest-environment jsdom
import { act } from "react";

import { type Root, createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { defaultMessages } from "../../../messages/default-messages.js";
import type { RitmoProps } from "../../../types/domain/games/ritmo-props.js";

import { Ritmo } from "./ritmo.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const messages = defaultMessages.ritmo;

let host: HTMLDivElement;
let root: Root;

function baseProps(overrides: Partial<RitmoProps> = {}): RitmoProps {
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

function render(props: RitmoProps) {
  act(() => root.render(<Ritmo {...props} />));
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

describe("view do Ritmo", () => {
  it("mostra carregando, erro, convite com custo do erro e teclas", () => {
    render(baseProps({ loading: true }));
    expect(host.textContent).toContain(messages.loading);
    expect(byTestId("ritmo-board")).toBeNull();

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
    expect(byTestId("ritmo-lives")?.dataset.lives).toBe("3");
    expect(host.textContent).toContain("D");
    expect(host.textContent).toContain("K");
    act(() => byTestId("ritmo-sound")!.click());
    expect(onToggleSound).toHaveBeenCalledTimes(1);
    act(() => byTestId("ritmo-start")!.click());
    expect(onRunStarted).toHaveBeenCalledTimes(1);
    expect(byTestId("ritmo-board")?.dataset.status).toBe("playing");
  });

  it("acerta nota perfeita, deixa as próximas passarem e termina com recompensa e perda", () => {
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
        reward: "granted",
        loss: { status: "charged", amountLabel: "3 faíscas" },
        onRunFinished,
      }),
    );
    act(() => byTestId("ritmo-start")!.click());
    const board = byTestId("ritmo-board")!;
    board.getBoundingClientRect = () =>
      ({
        x: 0,
        y: 0,
        left: 0,
        top: 0,
        right: 500,
        bottom: 400,
        width: 500,
        height: 400,
        toJSON: () => ({}),
      }) as DOMRect;

    now = 1_000 + 1_700;
    act(() => pendingFrame!(now));
    const note = host.querySelector('[data-testid="ritmo-note"]') as HTMLElement | null;
    expect(note).not.toBeNull();
    const lane = Number(note!.getAttribute("data-lane"));
    now = 1_000 + 1_800;
    act(() => {
      board.dispatchEvent(
        new MouseEvent("pointerdown", {
          bubbles: true,
          clientX: lane * 125 + 62,
          clientY: 200,
        }),
      );
    });
    expect(byTestId("ritmo-score")?.textContent).toBe("150");
    expect(byTestId("ritmo-board")?.dataset.status).toBe("playing");

    now = 1_000 + 6_000;
    act(() => pendingFrame!(now));
    expect(onRunFinished).toHaveBeenCalledTimes(1);
    expect(onRunFinished).toHaveBeenCalledWith(
      expect.objectContaining({ score: 150, hits: 1, perfects: 1, mistakes: 3, durationMs: 6_000 }),
    );
    expect(byTestId("ritmo-board")?.dataset.status).toBe("finished");
    expect(byTestId("ritmo-finish")).not.toBeNull();
    expect(byTestId("ritmo-reward")?.textContent).toContain("Você ganhou 5 faíscas!");
    expect(byTestId("ritmo-loss")?.dataset.lossStatus).toBe("charged");
    expect(byTestId("ritmo-loss")?.textContent).toContain("Perdeu 3 faíscas");
  });
});
