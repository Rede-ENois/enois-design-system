import type { QuebraCabecaBoard } from "../../types/domain/games/quebra-cabeca-board.js";
import type { QuebraCabecaDirection } from "../../types/domain/games/quebra-cabeca-direction.js";
import type { QuebraCabecaEvent } from "../../types/domain/games/quebra-cabeca-event.js";
import type { QuebraCabecaFinishReason } from "../../types/domain/games/quebra-cabeca-finish-reason.js";
import type { QuebraCabecaRng } from "../../types/domain/games/quebra-cabeca-rng.js";
import type { QuebraCabecaRunResult } from "../../types/domain/games/quebra-cabeca-run-result.js";
import type { QuebraCabecaSize } from "../../types/domain/games/quebra-cabeca-size.js";
import type { QuebraCabecaState } from "../../types/domain/games/quebra-cabeca-state.js";

/**
 * Quebra-cabeça deslizante: deslize uma peça vizinha para o espaço vazio até deixar os números em
 * ordem. Os quadros 1 e 2 são 3x3 (200 pontos cada); do 3º em diante são 4x4 (400 pontos). Cada
 * quadro tem um limite de jogadas: se acabarem sem resolver, é um erro (até 3, cada um custa uma
 * vida e 1 faísca) e um novo tabuleiro da mesma dificuldade entra. A partida dura 90 s ou até
 * apertar Encerrar.
 */
export const QUEBRA_CABECA_MAX_SCORE = 10_000;
export const QUEBRA_CABECA_MAX_MISTAKES = 3;
export const QUEBRA_CABECA_DURATION_MS = 90_000;
export const QUEBRA_CABECA_SMALL_SIZE = 3;
export const QUEBRA_CABECA_LARGE_SIZE = 4;
export const QUEBRA_CABECA_POINTS_SMALL = 200;
export const QUEBRA_CABECA_POINTS_LARGE = 400;
export const QUEBRA_CABECA_SMALL_MOVE_LIMIT = 32;
export const QUEBRA_CABECA_LARGE_MOVE_LIMIT = 64;

/** Deterministic mulberry32 RNG for tests; the game itself uses Math.random. */
export function createQuebraCabecaRng(seed: number): QuebraCabecaRng {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

function roll(rng: QuebraCabecaRng): number {
  return Math.min(0.999999, Math.max(0, rng()));
}

function solvedTiles(size: QuebraCabecaSize): number[] {
  const cells = size * size;
  return Array.from({ length: cells }, (_, index) => (index === cells - 1 ? 0 : index + 1));
}

function neighborsOf(index: number, size: QuebraCabecaSize): number[] {
  const row = Math.floor(index / size);
  const col = index % size;
  const neighbors: number[] = [];
  if (row > 0) neighbors.push(index - size);
  if (row < size - 1) neighbors.push(index + size);
  if (col > 0) neighbors.push(index - 1);
  if (col < size - 1) neighbors.push(index + 1);
  return neighbors;
}

/** True when every tile is in order and the empty space is at the bottom-right corner. */
export function isQuebraCabecaSolved(tiles: readonly number[]): boolean {
  const cells = tiles.length;
  for (let index = 0; index < cells - 1; index++) {
    if (tiles[index] !== index + 1) return false;
  }
  return tiles[cells - 1] === 0;
}

/** Tamanho do quadro pela posição: 1º e 2º 3x3; do 3º em diante 4x4. */
export function quebraCabecaBoardSize(boardIndex: number): QuebraCabecaSize {
  return boardIndex >= 2 ? QUEBRA_CABECA_LARGE_SIZE : QUEBRA_CABECA_SMALL_SIZE;
}

function shuffleDepth(boardIndex: number, rng: QuebraCabecaRng): number {
  if (boardIndex === 0) return 8 + Math.floor(roll(rng) * 5);
  if (boardIndex === 1) return 12 + Math.floor(roll(rng) * 5);
  if (boardIndex === 2) return 10 + Math.floor(roll(rng) * 5);
  return 14 + Math.floor(roll(rng) * 7);
}

/** Gera um tabuleiro sempre solucionável: parte da ordem certa e aplica jogadas válidas. */
export function generateQuebraCabecaBoard(
  rng: QuebraCabecaRng,
  boardIndex: number,
): QuebraCabecaBoard {
  const index = Math.max(0, Math.floor(boardIndex));
  const size = quebraCabecaBoardSize(index);
  const tiles = solvedTiles(size);
  let empty = tiles.length - 1;
  let previousEmpty = -1;
  const depth = shuffleDepth(index, rng);
  for (let step = 0; step < depth; step++) {
    const options = neighborsOf(empty, size).filter((candidate) => candidate !== previousEmpty);
    const pick = options[Math.floor(roll(rng) * options.length)]!;
    tiles[empty] = tiles[pick]!;
    tiles[pick] = 0;
    previousEmpty = empty;
    empty = pick;
  }
  if (isQuebraCabecaSolved(tiles)) {
    const options = neighborsOf(empty, size);
    const pick = options[Math.floor(roll(rng) * options.length)]!;
    tiles[empty] = tiles[pick]!;
    tiles[pick] = 0;
    empty = pick;
  }
  const moveLimit =
    size === QUEBRA_CABECA_SMALL_SIZE
      ? QUEBRA_CABECA_SMALL_MOVE_LIMIT
      : QUEBRA_CABECA_LARGE_MOVE_LIMIT;
  return { size, tiles, empty, moveLimit };
}

export function idleQuebraCabeca(): QuebraCabecaState {
  const size = QUEBRA_CABECA_SMALL_SIZE;
  const tiles = solvedTiles(size);
  return {
    status: "idle",
    size,
    tiles,
    empty: tiles.length - 1,
    moves: 0,
    moveLimit: QUEBRA_CABECA_SMALL_MOVE_LIMIT,
    boards: 0,
    mistakes: 0,
    score: 0,
    startedAt: 0,
    finishedAt: 0,
    finishReason: null,
    lastTickAt: 0,
  };
}

export function startQuebraCabeca(now: number, rng: QuebraCabecaRng): QuebraCabecaState {
  const board = generateQuebraCabecaBoard(rng, 0);
  return {
    ...idleQuebraCabeca(),
    status: "playing",
    ...board,
    startedAt: now,
    lastTickAt: now,
  };
}

function boardPoints(size: QuebraCabecaSize): number {
  return size === QUEBRA_CABECA_SMALL_SIZE
    ? QUEBRA_CABECA_POINTS_SMALL
    : QUEBRA_CABECA_POINTS_LARGE;
}

function timeFinished(
  state: QuebraCabecaState,
  now: number,
): { state: QuebraCabecaState; events: QuebraCabecaEvent[] } {
  return {
    state: {
      ...state,
      status: "finished",
      finishedAt: state.startedAt + QUEBRA_CABECA_DURATION_MS,
      finishReason: "time",
      lastTickAt: now,
    },
    events: [{ type: "finish" }],
  };
}

function adjacentToEmpty(state: QuebraCabecaState, tileIndex: number): boolean {
  if (!Number.isInteger(tileIndex) || tileIndex < 0 || tileIndex >= state.tiles.length) {
    return false;
  }
  const size = state.size;
  const tileRow = Math.floor(tileIndex / size);
  const tileCol = tileIndex % size;
  const emptyRow = Math.floor(state.empty / size);
  const emptyCol = state.empty % size;
  return Math.abs(tileRow - emptyRow) + Math.abs(tileCol - emptyCol) === 1;
}

/** Desliza a peça do índice tocado para o espaço vazio; ignora peças fora de alcance. */
export function slideQuebraCabeca(
  state: QuebraCabecaState,
  tileIndex: number,
  now: number,
  rng: QuebraCabecaRng,
): { state: QuebraCabecaState; events: QuebraCabecaEvent[] } {
  if (state.status !== "playing") return { state, events: [] };
  if (now - state.startedAt >= QUEBRA_CABECA_DURATION_MS) return timeFinished(state, now);
  if (tileIndex === state.empty || state.tiles[tileIndex] === 0) {
    return { state, events: [] };
  }
  if (!adjacentToEmpty(state, tileIndex)) return { state, events: [] };

  const tiles = state.tiles.slice();
  const movedTile = tiles[tileIndex]!;
  tiles[state.empty] = movedTile;
  tiles[tileIndex] = 0;
  const moves = state.moves + 1;
  const events: QuebraCabecaEvent[] = [{ type: "slide", tile: movedTile }];

  if (isQuebraCabecaSolved(tiles)) {
    const points = boardPoints(state.size);
    const boards = state.boards + 1;
    const score = Math.min(QUEBRA_CABECA_MAX_SCORE, state.score + points);
    events.push({ type: "solve", points, boards, size: state.size });
    const next = generateQuebraCabecaBoard(rng, boards);
    return {
      state: {
        ...state,
        ...next,
        moves: 0,
        boards,
        score,
        lastTickAt: now,
      },
      events,
    };
  }

  if (moves >= state.moveLimit) {
    const mistakes = state.mistakes + 1;
    events.push({ type: "fail", mistakes });
    if (mistakes >= QUEBRA_CABECA_MAX_MISTAKES) {
      events.push({ type: "finish" });
      return {
        state: {
          ...state,
          status: "finished",
          tiles,
          empty: tileIndex,
          moves,
          mistakes,
          finishedAt: now,
          finishReason: "mistakes",
          lastTickAt: now,
        },
        events,
      };
    }
    const next = generateQuebraCabecaBoard(rng, state.boards);
    return {
      state: {
        ...state,
        ...next,
        moves: 0,
        mistakes,
        lastTickAt: now,
      },
      events,
    };
  }

  return {
    state: {
      ...state,
      tiles,
      empty: tileIndex,
      moves,
      lastTickAt: now,
    },
    events,
  };
}

/** Atalho de teclado: a seta indica para onde a peça vizinha desliza. */
export function slideQuebraCabecaDirection(
  state: QuebraCabecaState,
  direction: QuebraCabecaDirection,
  now: number,
  rng: QuebraCabecaRng,
): { state: QuebraCabecaState; events: QuebraCabecaEvent[] } {
  if (state.status !== "playing") return { state, events: [] };
  const size = state.size;
  const row = Math.floor(state.empty / size);
  const col = state.empty % size;
  let tileIndex = -1;
  if (direction === "up" && row < size - 1) tileIndex = state.empty + size;
  if (direction === "down" && row > 0) tileIndex = state.empty - size;
  if (direction === "left" && col < size - 1) tileIndex = state.empty + 1;
  if (direction === "right" && col > 0) tileIndex = state.empty - 1;
  if (tileIndex < 0) return { state, events: [] };
  return slideQuebraCabeca(state, tileIndex, now, rng);
}

/** Avança o relógio do quadro: encerra por tempo ao passar de 90 s. */
export function tickQuebraCabeca(
  state: QuebraCabecaState,
  now: number,
): { state: QuebraCabecaState; events: QuebraCabecaEvent[] } {
  if (state.status !== "playing") return { state, events: [] };
  if (now - state.startedAt >= QUEBRA_CABECA_DURATION_MS) return timeFinished(state, now);
  return { state: { ...state, lastTickAt: now }, events: [] };
}

/** Encerra a partida manualmente, mantendo pontos e duração reais. */
export function finishQuebraCabeca(
  state: QuebraCabecaState,
  now: number,
): { state: QuebraCabecaState; events: QuebraCabecaEvent[] } {
  if (state.status !== "playing") return { state, events: [] };
  const clampedNow = Math.max(
    state.startedAt,
    Math.min(now, state.startedAt + QUEBRA_CABECA_DURATION_MS),
  );
  const finishReason: QuebraCabecaFinishReason = "manual";
  return {
    state: {
      ...state,
      status: "finished",
      finishedAt: clampedNow,
      finishReason,
      lastTickAt: now,
    },
    events: [{ type: "finish" }],
  };
}

export function resultOfQuebraCabeca(state: QuebraCabecaState): QuebraCabecaRunResult {
  return {
    score: state.score,
    boards: state.boards,
    mistakes: state.mistakes,
    durationMs: state.finishedAt > state.startedAt ? state.finishedAt - state.startedAt : 0,
  };
}
