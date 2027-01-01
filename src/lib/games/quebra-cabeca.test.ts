import { describe, expect, it } from "vitest";

import type { QuebraCabecaState } from "../../types/domain/games/quebra-cabeca-state.js";

import {
  QUEBRA_CABECA_DURATION_MS,
  QUEBRA_CABECA_LARGE_MOVE_LIMIT,
  QUEBRA_CABECA_LARGE_SIZE,
  QUEBRA_CABECA_MAX_MISTAKES,
  QUEBRA_CABECA_MAX_SCORE,
  QUEBRA_CABECA_POINTS_LARGE,
  QUEBRA_CABECA_POINTS_SMALL,
  QUEBRA_CABECA_SMALL_MOVE_LIMIT,
  QUEBRA_CABECA_SMALL_SIZE,
  createQuebraCabecaRng,
  finishQuebraCabeca,
  generateQuebraCabecaBoard,
  idleQuebraCabeca,
  isQuebraCabecaSolved,
  quebraCabecaBoardSize,
  resultOfQuebraCabeca,
  slideQuebraCabeca,
  slideQuebraCabecaDirection,
  startQuebraCabeca,
  tickQuebraCabeca,
} from "./quebra-cabeca.js";

function inversions(tiles: readonly number[]): number {
  let count = 0;
  const numbers = tiles.filter((tile) => tile !== 0);
  for (let i = 0; i < numbers.length; i++) {
    for (let j = i + 1; j < numbers.length; j++) {
      if (numbers[i]! > numbers[j]!) count += 1;
    }
  }
  return count;
}

function solvable(tiles: readonly number[], size: 3 | 4): boolean {
  const total = inversions(tiles);
  if (size === 3) return total % 2 === 0;
  const empty = tiles.indexOf(0);
  const blankRowFromBottom = size - Math.floor(empty / size);
  return (total + blankRowFromBottom) % 2 === 1;
}

describe("motor do Quebra-cabeça", () => {
  it("estado inicial vem resolvido, parado e zerado", () => {
    const state = idleQuebraCabeca();
    expect(state.status).toBe("idle");
    expect(state.size).toBe(QUEBRA_CABECA_SMALL_SIZE);
    expect(state.tiles).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 0]);
    expect(state.empty).toBe(8);
    expect(isQuebraCabecaSolved(state.tiles)).toBe(true);
    expect(isQuebraCabecaSolved([1, 2, 3, 4, 5, 6, 7, 0, 8])).toBe(false);
    expect(state.moves).toBe(0);
    expect(state.moveLimit).toBe(QUEBRA_CABECA_SMALL_MOVE_LIMIT);
    expect(state.boards).toBe(0);
    expect(state.mistakes).toBe(0);
    expect(state.score).toBe(0);
    expect(resultOfQuebraCabeca(state)).toEqual({
      score: 0,
      boards: 0,
      mistakes: 0,
      durationMs: 0,
    });
  });

  it("gera tabuleiros determinísticos, válidos e sempre solucionáveis", () => {
    expect(quebraCabecaBoardSize(0)).toBe(3);
    expect(quebraCabecaBoardSize(1)).toBe(3);
    expect(quebraCabecaBoardSize(2)).toBe(4);
    expect(quebraCabecaBoardSize(7)).toBe(4);

    for (let seed = 1; seed <= 12; seed++) {
      for (const boardIndex of [0, 1, 2, 3]) {
        const first = generateQuebraCabecaBoard(createQuebraCabecaRng(seed), boardIndex);
        const again = generateQuebraCabecaBoard(createQuebraCabecaRng(seed), boardIndex);
        expect(again).toEqual(first);
        const cells = first.size * first.size;
        expect(first.tiles).toHaveLength(cells);
        expect([...first.tiles].sort((a, b) => a - b)).toEqual(
          Array.from({ length: cells }, (_, index) => index),
        );
        expect(first.tiles[first.empty]).toBe(0);
        expect(isQuebraCabecaSolved(first.tiles)).toBe(false);
        expect(solvable(first.tiles, first.size)).toBe(true);
        expect(first.moveLimit).toBe(
          first.size === 3 ? QUEBRA_CABECA_SMALL_MOVE_LIMIT : QUEBRA_CABECA_LARGE_MOVE_LIMIT,
        );
      }
    }
    const board3 = generateQuebraCabecaBoard(createQuebraCabecaRng(7), 2);
    expect(board3.size).toBe(QUEBRA_CABECA_LARGE_SIZE);
    expect(board3.tiles).toHaveLength(16);
  });

  it("start inicia a partida no primeiro quadro 3x3 embaralhado", () => {
    const rng = createQuebraCabecaRng(42);
    const state = startQuebraCabeca(1_000, rng);
    expect(state.status).toBe("playing");
    expect(state.size).toBe(3);
    expect(state.boards).toBe(0);
    expect(state.moves).toBe(0);
    expect(state.score).toBe(0);
    expect(state.mistakes).toBe(0);
    expect(state.startedAt).toBe(1_000);
    expect(state.lastTickAt).toBe(1_000);
    expect(isQuebraCabecaSolved(state.tiles)).toBe(false);
    expect(state.tiles[state.empty]).toBe(0);
  });

  it("ignora peças fora de alcance e desliza só vizinhas válidas, inclusive pelo teclado", () => {
    const rng = createQuebraCabecaRng(11);
    const state = startQuebraCabeca(1_000, rng);
    expect(slideQuebraCabeca(state, state.empty, 1_100, rng).state).toBe(state);
    const far = (state.empty + 4) % state.tiles.length;
    expect(slideQuebraCabeca(state, far, 1_100, rng).state).toBe(state);
    expect(slideQuebraCabeca(state, -1, 1_100, rng).state).toBe(state);

    const row = Math.floor(state.empty / state.size);
    const col = state.empty % state.size;
    const candidate = row > 0 ? state.empty - state.size : state.empty + state.size;
    const moved = slideQuebraCabeca(state, candidate, 1_200, rng);
    expect(moved.state.moves).toBe(1);
    expect(moved.state.empty).toBe(candidate);
    expect(moved.state.tiles[candidate]).toBe(0);
    expect(moved.state.tiles[state.empty]).toBe(state.tiles[candidate]);
    expect(moved.events).toEqual([{ type: "slide", tile: state.tiles[candidate] }]);
    expect(moved.state.lastTickAt).toBe(1_200);

    const viaKey = slideQuebraCabecaDirection(state, row > 0 ? "down" : "up", 1_200, rng);
    expect(viaKey.state.empty).toBe(candidate);
    expect(viaKey.state.moves).toBe(1);

    const impossibleDirection =
      col === 0 ? "right" : col === state.size - 1 ? "left" : row === 0 ? "down" : "up";
    expect(slideQuebraCabecaDirection(state, impossibleDirection, 1_200, rng).state).toBe(state);
  });

  it("resolve o quadro 3x3 uma jogada antes do fim e dá 200 pontos", () => {
    const rng = createQuebraCabecaRng(5);
    const base: QuebraCabecaState = {
      ...idleQuebraCabeca(),
      status: "playing",
      tiles: [1, 2, 3, 4, 5, 6, 7, 0, 8],
      empty: 7,
      startedAt: 1_000,
      lastTickAt: 1_000,
    };
    const result = slideQuebraCabeca(base, 8, 1_500, rng);
    expect(result.state.score).toBe(QUEBRA_CABECA_POINTS_SMALL);
    expect(result.state.boards).toBe(1);
    expect(result.state.moves).toBe(0);
    expect(result.state.status).toBe("playing");
    expect(result.state.size).toBe(3);
    expect(result.state.moveLimit).toBe(QUEBRA_CABECA_SMALL_MOVE_LIMIT);
    expect(isQuebraCabecaSolved(result.state.tiles)).toBe(false);
    expect(result.events[0]).toEqual({ type: "slide", tile: 8 });
    expect(result.events[1]).toEqual({
      type: "solve",
      points: QUEBRA_CABECA_POINTS_SMALL,
      boards: 1,
      size: 3,
    });
  });

  it("resolve o quadro 4x4 e dá 400 pontos, respeitando o teto de placar", () => {
    const rng = createQuebraCabecaRng(9);
    const base: QuebraCabecaState = {
      ...idleQuebraCabeca(),
      status: "playing",
      size: 4,
      tiles: [...Array.from({ length: 15 }, (_, index) => index + 1).slice(0, 14), 0, 15],
      empty: 14,
      moveLimit: QUEBRA_CABECA_LARGE_MOVE_LIMIT,
      boards: 2,
      score: QUEBRA_CABECA_MAX_SCORE - 100,
      startedAt: 1_000,
      lastTickAt: 1_000,
    };
    const result = slideQuebraCabeca(base, 15, 2_000, rng);
    expect(result.state.score).toBe(QUEBRA_CABECA_MAX_SCORE);
    expect(result.state.boards).toBe(3);
    expect(result.state.size).toBe(4);
    expect(result.events[1]).toEqual({
      type: "solve",
      points: QUEBRA_CABECA_POINTS_LARGE,
      boards: 3,
      size: 4,
    });
  });

  it("estourar o limite de jogadas conta erro, troca o tabuleiro e encerra na terceira falha", () => {
    const rng = createQuebraCabecaRng(21);
    const start = startQuebraCabeca(1_000, rng);
    let state = start;
    const startRow = Math.floor(start.empty / start.size);
    const neighbor = startRow > 0 ? start.empty - start.size : start.empty + start.size;
    const limit = start.moveLimit;
    let now = 1_000;
    for (let move = 0; move < limit; move++) {
      now += 100;
      const target = move % 2 === 0 ? neighbor : start.empty;
      const previous = state;
      const step = slideQuebraCabeca(previous, target, now, rng);
      state = step.state;
      if (move < limit - 1) {
        expect(state.mistakes).toBe(0);
        expect(state.moves).toBe(move + 1);
        expect(step.events).toEqual([{ type: "slide", tile: previous.tiles[target] }]);
      } else {
        expect(state.mistakes).toBe(1);
        expect(state.moves).toBe(0);
        expect(state.boards).toBe(0);
        expect(state.score).toBe(0);
        expect(state.status).toBe("playing");
        expect(step.events.some((event) => event.type === "fail")).toBe(true);
      }
    }

    const failState: QuebraCabecaState = {
      ...state,
      mistakes: QUEBRA_CABECA_MAX_MISTAKES - 1,
      moveLimit: 1,
    };
    const failRow = Math.floor(failState.empty / failState.size);
    const failNeighbor =
      failRow > 0 ? failState.empty - failState.size : failState.empty + failState.size;
    const last = slideQuebraCabeca(failState, failNeighbor, now + 100, rng);
    expect(last.state.status).toBe("finished");
    expect(last.state.finishReason).toBe("mistakes");
    expect(last.state.mistakes).toBe(QUEBRA_CABECA_MAX_MISTAKES);
    expect(last.state.finishedAt).toBe(now + 100);
    expect(last.events.map((event) => event.type)).toEqual(["slide", "fail", "finish"]);
    expect(resultOfQuebraCabeca(last.state)).toEqual({
      score: 0,
      boards: 0,
      mistakes: QUEBRA_CABECA_MAX_MISTAKES,
      durationMs: now + 100 - 1_000,
    });
  });

  it("encerra por tempo aos 90 s, recusa jogadas depois do prazo e permite encerrar antes", () => {
    const rng = createQuebraCabecaRng(3);
    const state = startQuebraCabeca(5_000, rng);
    const before = tickQuebraCabeca(state, 5_000 + QUEBRA_CABECA_DURATION_MS - 1);
    expect(before.state.status).toBe("playing");
    expect(before.state.lastTickAt).toBe(5_000 + QUEBRA_CABECA_DURATION_MS - 1);
    expect(before.events).toEqual([]);
    const timedOut = tickQuebraCabeca(state, 5_000 + QUEBRA_CABECA_DURATION_MS);
    expect(timedOut.state.status).toBe("finished");
    expect(timedOut.state.finishReason).toBe("time");
    expect(timedOut.state.finishedAt).toBe(5_000 + QUEBRA_CABECA_DURATION_MS);
    expect(timedOut.events).toEqual([{ type: "finish" }]);
    expect(resultOfQuebraCabeca(timedOut.state).durationMs).toBe(QUEBRA_CABECA_DURATION_MS);

    const lateRow = Math.floor(state.empty / state.size);
    const lateNeighbor = lateRow > 0 ? state.empty - state.size : state.empty + state.size;
    const late = slideQuebraCabeca(state, lateNeighbor, 5_000 + QUEBRA_CABECA_DURATION_MS, rng);
    expect(late.state.status).toBe("finished");
    expect(late.state.finishReason).toBe("time");
    expect(late.state.moves).toBe(0);
    expect(late.events).toEqual([{ type: "finish" }]);
    expect(tickQuebraCabeca(timedOut.state, 200_000).state).toBe(timedOut.state);

    const manual = finishQuebraCabeca(state, 9_000);
    expect(manual.state.status).toBe("finished");
    expect(manual.state.finishReason).toBe("manual");
    expect(manual.state.finishedAt).toBe(9_000);
    expect(manual.state.lastTickAt).toBe(9_000);
    expect(manual.events).toEqual([{ type: "finish" }]);
    expect(resultOfQuebraCabeca(manual.state).durationMs).toBe(4_000);
    expect(finishQuebraCabeca(manual.state, 9_500).state).toBe(manual.state);
    expect(finishQuebraCabeca(idleQuebraCabeca(), 9_500).state.status).toBe("idle");

    const clamped = finishQuebraCabeca(state, 5_000 + QUEBRA_CABECA_DURATION_MS + 50_000);
    expect(clamped.state.finishedAt).toBe(5_000 + QUEBRA_CABECA_DURATION_MS);
  });
});
