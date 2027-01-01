// @vitest-environment jsdom
import { act } from "react";

import { type Root, createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { defaultMessages } from "../../../messages/default-messages.js";
import type { QuebraCabecaProps } from "../../../types/domain/games/quebra-cabeca-props.js";

import { QuebraCabeca } from "./quebra-cabeca.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const messages = defaultMessages.quebraCabeca;

let host: HTMLDivElement;
let root: Root;

function baseProps(overrides: Partial<QuebraCabecaProps> = {}): QuebraCabecaProps {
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

function render(props: QuebraCabecaProps) {
  act(() => root.render(<QuebraCabeca {...props} />));
}

const byTestId = (id: string) => host.querySelector(`[data-testid="${id}"]`) as HTMLElement | null;
const buttonWith = (text: string) =>
  [...host.querySelectorAll("button")].find((button) => button.textContent?.includes(text));

function currentTiles(): number[] {
  const arena = byTestId("quebra-arena")!;
  const size = Number(arena.dataset.size);
  const tiles = Array.from({ length: size * size }, () => 0);
  for (const button of host.querySelectorAll<HTMLButtonElement>('[data-testid="quebra-tile"]')) {
    tiles[Number(button.dataset.index)] = Number(button.dataset.tile);
  }
  return tiles;
}

function clickTile(index: number) {
  const button = host.querySelector<HTMLButtonElement>(
    `[data-testid="quebra-tile"][data-index="${index}"]`,
  )!;
  act(() => button.click());
}

/** BFS mínimo para o 3x3: devolve os índices de célula a clicar, em ordem. */
function solvePath(tiles: number[]): number[] {
  const size = 3;
  const goal = "123456780";
  const start = tiles.join("");
  if (start === goal) return [];
  const parent = new Map<string, { prev: string; tileIndex: number }>();
  parent.set(start, { prev: "", tileIndex: -1 });
  const queue = [start];
  for (let head = 0; head < queue.length; head += 1) {
    const current = queue[head]!;
    const empty = current.indexOf("0");
    const row = Math.floor(empty / size);
    const col = empty % size;
    const neighbors: number[] = [];
    if (row > 0) neighbors.push(empty - size);
    if (row < size - 1) neighbors.push(empty + size);
    if (col > 0) neighbors.push(empty - 1);
    if (col < size - 1) neighbors.push(empty + 1);
    for (const index of neighbors) {
      const chars = current.split("");
      chars[empty] = chars[index]!;
      chars[index] = "0";
      const next = chars.join("");
      if (parent.has(next)) continue;
      parent.set(next, { prev: current, tileIndex: index });
      if (next === goal) {
        const path: number[] = [];
        let cursor = next;
        while (cursor !== start) {
          const entry = parent.get(cursor)!;
          path.push(entry.tileIndex);
          cursor = entry.prev;
        }
        return path.reverse();
      }
      queue.push(next);
    }
  }
  throw new Error("tabuleiro sem solução");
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

describe("view do Quebra-cabeça", () => {
  it("mostra carregando, erro, convite com custo do erro e resolve o primeiro quadro 3x3", () => {
    render(baseProps({ loading: true }));
    expect(host.textContent).toContain(messages.loading);
    expect(byTestId("quebra-arena")).toBeNull();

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
        bestScore: 400,
        backHref: "/experiencias",
      }),
    );
    expect(host.textContent).toContain(messages.title);
    expect(host.textContent).toContain("5 faíscas por partida");
    expect(host.textContent).toContain("1 faísca");
    expect(host.querySelector('a[href="/experiencias"]')?.textContent).toContain(
      messages.backToHub,
    );
    expect(byTestId("quebra-lives")?.dataset.lives).toBe("3");
    expect(byTestId("quebra-best")?.textContent).toContain("Recorde: 400");
    expect(byTestId("quebra-moves")?.textContent).toContain("0 / 32");
    expect(byTestId("quebra-size")?.textContent).toContain("Tabuleiro 3×3");
    act(() => byTestId("quebra-sound")!.click());
    expect(onToggleSound).toHaveBeenCalledTimes(1);

    act(() => byTestId("quebra-start")!.click());
    expect(onRunStarted).toHaveBeenCalledTimes(1);
    const arena = byTestId("quebra-arena")!;
    expect(arena.dataset.status).toBe("playing");
    expect(arena.dataset.size).toBe("3");
    expect(arena.dataset.boards).toBe("0");
    expect(arena.dataset.moves).toBe("0");
    expect(arena.dataset.moveLimit).toBe("32");
    expect(arena.dataset.mistakes).toBe("0");
    expect(byTestId("quebra-board")?.textContent).toContain("Quadro 1");
    expect(host.querySelectorAll('[data-testid="quebra-tile"]')).toHaveLength(8);
    expect(host.querySelectorAll('[data-testid="quebra-hole"]')).toHaveLength(1);

    const tiles = currentTiles();
    expect(tiles[Number(arena.dataset.empty)]).toBe(0);
    const empty = Number(arena.dataset.empty);
    const size = 3;
    const row = Math.floor(empty / size);
    const col = empty % size;
    const neighbor = row > 0 ? empty - size : empty + size;

    // Toque numa peça fora de alcance: não conta jogada.
    const far = [...Array(9).keys()].find(
      (index) =>
        tiles[index] !== 0 &&
        Math.abs(Math.floor(index / size) - row) + Math.abs((index % size) - col) > 1,
    )!;
    clickTile(far);
    expect(arena.dataset.moves).toBe("0");
    expect(arena.dataset.empty).toBe(String(empty));

    // Teclado: a seta desliza a peça vizinha para o espaço vazio.
    now += 100;
    act(() => {
      window.dispatchEvent(
        new KeyboardEvent("keydown", { key: row > 0 ? "ArrowDown" : "ArrowUp" }),
      );
    });
    expect(arena.dataset.moves).toBe("1");
    expect(arena.dataset.empty).toBe(String(neighbor));

    // Resolve o quadro pelo caminho mínimo.
    for (const index of solvePath(currentTiles())) {
      now += 100;
      clickTile(index);
    }
    expect(arena.dataset.boards).toBe("1");
    expect(arena.dataset.moves).toBe("0");
    expect(arena.dataset.empty).not.toBe(String(neighbor));
    expect(byTestId("quebra-score")?.textContent).toBe("200");
    expect(byTestId("quebra-board")?.textContent).toContain("Quadro 2");
    expect(byTestId("quebra-size")?.textContent).toContain("Tabuleiro 3×3");
    expect(host.querySelectorAll('[data-testid="quebra-tile"]')).toHaveLength(8);
    expect(pendingFrame).not.toBeNull();
  });

  it("estoura o limite de jogadas, conta um erro, encerra e mostra recompensa, perda e reinício", () => {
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
    act(() => byTestId("quebra-start")!.click());
    const arena = byTestId("quebra-arena")!;
    const startTiles = currentTiles();
    const startEmpty = Number(arena.dataset.empty);
    const row = Math.floor(startEmpty / 3);
    const neighbor = row > 0 ? startEmpty - 3 : startEmpty + 3;
    expect(startTiles[neighbor]).not.toBe(0);
    for (let move = 0; move < 32; move += 1) {
      now += 50;
      clickTile(move % 2 === 0 ? neighbor : startEmpty);
    }
    expect(arena.dataset.mistakes).toBe("1");
    expect(arena.dataset.moves).toBe("0");
    expect(arena.dataset.boards).toBe("0");
    expect(byTestId("quebra-lives")?.dataset.lives).toBe("2");
    expect(byTestId("quebra-score")?.textContent).toBe("0");
    expect(arena.dataset.status).toBe("playing");

    now += 1_000;
    act(() => byTestId("quebra-finish-button")!.click());
    expect(onRunFinished).toHaveBeenCalledTimes(1);
    const result = onRunFinished.mock.calls[0]![0] as {
      score: number;
      boards: number;
      mistakes: number;
      durationMs: number;
    };
    expect(result.score).toBe(0);
    expect(result.boards).toBe(0);
    expect(result.mistakes).toBe(1);
    expect(result.durationMs).toBeGreaterThanOrEqual(2_000);
    expect(arena.dataset.status).toBe("finished");
    expect(arena.dataset.finishReason).toBe("manual");
    expect(byTestId("quebra-finish")?.textContent).toContain(messages.finishManual);
    expect(byTestId("quebra-reward")?.textContent).toContain("Você ganhou 5 faíscas!");
    expect(byTestId("quebra-loss")?.dataset.lossStatus).toBe("charged");
    expect(byTestId("quebra-loss")?.textContent).toContain("Perdeu 1 faísca");

    act(() => byTestId("quebra-again")!.click());
    expect(arena.dataset.status).toBe("playing");
    expect(byTestId("quebra-score")?.textContent).toBe("0");
    expect(byTestId("quebra-lives")?.dataset.lives).toBe("3");
    expect(byTestId("quebra-board")?.textContent).toContain("Quadro 1");
    expect(pendingFrame).not.toBeNull();
  });

  it("termina sozinho aos 90 s e mostra perda perdoada, bônus de recorde e meta não batida", () => {
    let now = 5_000;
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
        reward: "below_goal",
        loss: { status: "waived" },
        recordBonusLabel: "10 faíscas",
        onRunFinished,
      }),
    );
    act(() => byTestId("quebra-start")!.click());
    const arena = byTestId("quebra-arena")!;
    now = 5_000 + 90_000;
    act(() => pendingFrame!(now));
    expect(onRunFinished).toHaveBeenCalledTimes(1);
    const result = onRunFinished.mock.calls[0]![0] as { durationMs: number };
    expect(result.durationMs).toBe(90_000);
    expect(arena.dataset.status).toBe("finished");
    expect(arena.dataset.finishReason).toBe("time");
    expect(byTestId("quebra-finish")?.textContent).toContain(messages.finishTime);
    expect(byTestId("quebra-reward")?.textContent).toContain("Faltaram 800 pontos");
    expect(byTestId("quebra-loss")?.dataset.lossStatus).toBe("waived");
    expect(byTestId("quebra-loss")?.textContent).toContain(messages.lossWaived);
    expect(byTestId("quebra-record-bonus")?.textContent).toContain("Bônus de recorde: 10 faíscas!");
  });

  it("encerra na terceira bola de jogadas esgotadas com a mensagem de erros demais", () => {
    let now = 1_000;
    vi.spyOn(performance, "now").mockImplementation(() => now);
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    vi.spyOn(window, "requestAnimationFrame").mockImplementation(() => 1);
    const onRunFinished = vi.fn();
    render(baseProps({ onRunFinished }));
    act(() => byTestId("quebra-start")!.click());
    const arena = byTestId("quebra-arena")!;
    for (let mistake = 0; mistake < 3; mistake += 1) {
      expect(arena.dataset.mistakes).toBe(String(mistake));
      const startEmpty = Number(arena.dataset.empty);
      const row = Math.floor(startEmpty / 3);
      const neighbor = row > 0 ? startEmpty - 3 : startEmpty + 3;
      for (let move = 0; move < 32; move += 1) {
        now += 20;
        clickTile(move % 2 === 0 ? neighbor : startEmpty);
      }
    }
    expect(arena.dataset.mistakes).toBe("3");
    expect(arena.dataset.status).toBe("finished");
    expect(arena.dataset.finishReason).toBe("mistakes");
    expect(onRunFinished).toHaveBeenCalledTimes(1);
    expect(byTestId("quebra-finish")?.textContent).toContain(messages.finishMistakes);
    expect(byTestId("quebra-lives")?.dataset.lives).toBe("0");
  });
});
