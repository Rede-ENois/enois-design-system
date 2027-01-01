import type { CircuitoEvent } from "../../types/domain/games/circuito-event.js";
import type { CircuitoFinishReason } from "../../types/domain/games/circuito-finish-reason.js";
import type { CircuitoRng } from "../../types/domain/games/circuito-rng.js";
import type { CircuitoRunResult } from "../../types/domain/games/circuito-run-result.js";
import type { CircuitoState } from "../../types/domain/games/circuito-state.js";
import type { CircuitoTile } from "../../types/domain/games/circuito-tile.js";

/**
 * Circuito: gire os tubos do quadro 4×4 para conectar a fonte às lâmpadas e aperte Ligar.
 * Energizar com a luz apagada é curto-circuito: custa uma vida (até 3) e 1 faísca do saldo.
 * Cada quadro ligado soma 200 pontos e abre um quadro novo; a partida dura 60 s ou o botão Encerrar.
 */
export const CIRCUITO_SIZE = 4;
export const CIRCUITO_CELLS = CIRCUITO_SIZE * CIRCUITO_SIZE;
export const CIRCUITO_MAX_SCORE = 10_000;
export const CIRCUITO_MAX_MISTAKES = 3;
export const CIRCUITO_DURATION_MS = 60_000;
export const CIRCUITO_BOARD_POINTS = 200;
export const CIRCUITO_LAMPS = 2;

export const CIRCUITO_NORTH = 1;
export const CIRCUITO_EAST = 2;
export const CIRCUITO_SOUTH = 4;
export const CIRCUITO_WEST = 8;

/** Deterministic mulberry32 RNG for tests; the game itself uses Math.random. */
export function createCircuitoRng(seed: number): CircuitoRng {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

function roll(rng: CircuitoRng): number {
  return Math.min(0.999999, Math.max(0, rng()));
}

function shuffle<T>(items: T[], rng: CircuitoRng): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(roll(rng) * (i + 1));
    const tmp = items[i]!;
    items[i] = items[j]!;
    items[j] = tmp;
  }
  return items;
}

/** Máscara atual do tubo depois de girar no sentido horário (N→L→S→O). */
export function circuitoMask(tile: CircuitoTile): number {
  const rotation = ((tile.rotation % 4) + 4) % 4;
  if (rotation === 0) return tile.base & 15;
  return ((tile.base << rotation) | (tile.base >>> (4 - rotation))) & 15;
}

/** Células energizadas a partir da fonte (entrada oeste da casa 0,0) com as conexões batendo. */
export function circuitoPowered(tiles: CircuitoTile[]): Set<number> {
  const masks = tiles.map(circuitoMask);
  const powered = new Set<number>();
  const queue: number[] = [];
  if ((masks[0]! & CIRCUITO_WEST) !== 0) {
    powered.add(0);
    queue.push(0);
  }
  let head = 0;
  while (head < queue.length) {
    const current = queue[head++]!;
    const col = current % CIRCUITO_SIZE;
    const row = Math.floor(current / CIRCUITO_SIZE);
    const mask = masks[current]!;
    const tryConnect = (neighbor: number, ownBit: number, neighborBit: number) => {
      if ((mask & ownBit) === 0) return;
      if (neighbor < 0 || neighbor >= CIRCUITO_CELLS) return;
      if ((masks[neighbor]! & neighborBit) === 0) return;
      if (powered.has(neighbor)) return;
      powered.add(neighbor);
      queue.push(neighbor);
    };
    if (row > 0) tryConnect(current - CIRCUITO_SIZE, CIRCUITO_NORTH, CIRCUITO_SOUTH);
    if (col < CIRCUITO_SIZE - 1) tryConnect(current + 1, CIRCUITO_EAST, CIRCUITO_WEST);
    if (row < CIRCUITO_SIZE - 1)
      tryConnect(current + CIRCUITO_SIZE, CIRCUITO_SOUTH, CIRCUITO_NORTH);
    if (col > 0) tryConnect(current - 1, CIRCUITO_WEST, CIRCUITO_EAST);
  }
  return powered;
}

/** Todas as lâmpadas do quadro estão recebendo energia? */
export function isCircuitoSolved(tiles: CircuitoTile[]): boolean {
  const powered = circuitoPowered(tiles);
  let lamps = 0;
  for (let index = 0; index < tiles.length; index++) {
    if (!tiles[index]!.lamp) continue;
    lamps += 1;
    if (!powered.has(index)) return false;
  }
  return lamps > 0;
}

/**
 * Gera um quadro com árvore de tubos conectando todas as 16 casas (a solução é rotação 0 em
 * todos), escolhe 2 lâmpadas e embaralha as rotações garantindo que o quadro comece apagado.
 */
export function generateCircuitoBoard(rng: CircuitoRng): CircuitoTile[] {
  const masks = new Array<number>(CIRCUITO_CELLS).fill(0);
  const visited = new Array<boolean>(CIRCUITO_CELLS).fill(false);
  visited[0] = true;
  const stack = [0];
  while (stack.length > 0) {
    const current = stack[stack.length - 1]!;
    const col = current % CIRCUITO_SIZE;
    const row = Math.floor(current / CIRCUITO_SIZE);
    const neighbors: Array<{ index: number; bit: number; opposite: number }> = [];
    if (row > 0 && !visited[current - CIRCUITO_SIZE]) {
      neighbors.push({
        index: current - CIRCUITO_SIZE,
        bit: CIRCUITO_NORTH,
        opposite: CIRCUITO_SOUTH,
      });
    }
    if (col < CIRCUITO_SIZE - 1 && !visited[current + 1]) {
      neighbors.push({ index: current + 1, bit: CIRCUITO_EAST, opposite: CIRCUITO_WEST });
    }
    if (row < CIRCUITO_SIZE - 1 && !visited[current + CIRCUITO_SIZE]) {
      neighbors.push({
        index: current + CIRCUITO_SIZE,
        bit: CIRCUITO_SOUTH,
        opposite: CIRCUITO_NORTH,
      });
    }
    if (col > 0 && !visited[current - 1]) {
      neighbors.push({ index: current - 1, bit: CIRCUITO_WEST, opposite: CIRCUITO_EAST });
    }
    if (neighbors.length === 0) {
      stack.pop();
      continue;
    }
    const pick = neighbors[Math.floor(roll(rng) * neighbors.length)]!;
    masks[current] = masks[current]! | pick.bit;
    masks[pick.index] = masks[pick.index]! | pick.opposite;
    visited[pick.index] = true;
    stack.push(pick.index);
  }
  masks[0] = masks[0]! | CIRCUITO_WEST;
  const indices = Array.from({ length: CIRCUITO_CELLS }, (_, index) => index);
  const lampSet = new Set(shuffle(indices.slice(1), rng).slice(0, CIRCUITO_LAMPS));
  const rotations = new Array<number>(CIRCUITO_CELLS).fill(0);
  for (let attempt = 0; attempt < 24; attempt++) {
    for (let index = 0; index < CIRCUITO_CELLS; index++) {
      rotations[index] = Math.floor(roll(rng) * 4);
    }
    // Pelo menos 7 tubos fora da posição original para o quadro não nascer quase pronto.
    const order = shuffle([...indices], rng);
    for (let i = 0; i < 7; i++) {
      const index = order[i]!;
      if (rotations[index] === 0) rotations[index] = 1 + Math.floor(roll(rng) * 3);
    }
    const candidate = indices.map((index) => ({
      base: masks[index]!,
      rotation: rotations[index]!,
      lamp: lampSet.has(index),
    }));
    if (!isCircuitoSolved(candidate)) return candidate;
  }
  const fallback = indices.map((index) => ({
    base: masks[index]!,
    rotation: index === 0 ? 1 : 0,
    lamp: lampSet.has(index),
  }));
  return fallback;
}

export function idleCircuito(): CircuitoState {
  return {
    status: "idle",
    tiles: [],
    cursor: 0,
    boards: 0,
    mistakes: 0,
    score: 0,
    startedAt: 0,
    finishedAt: 0,
    finishReason: null,
    lastTickAt: 0,
  };
}

export function startCircuito(now: number, rng: CircuitoRng): CircuitoState {
  return {
    ...idleCircuito(),
    status: "playing",
    tiles: generateCircuitoBoard(rng),
    startedAt: now,
    lastTickAt: now,
  };
}

/** Gira o tubo 90° no sentido horário e move o cursor para ele. */
export function rotateCircuito(state: CircuitoState, index: number): CircuitoState {
  if (state.status !== "playing") return state;
  if (index < 0 || index >= state.tiles.length) return state;
  const tiles = state.tiles.slice();
  const tile = tiles[index]!;
  tiles[index] = { ...tile, rotation: (tile.rotation + 1) % 4 };
  return { ...state, tiles, cursor: index };
}

/** Move o cursor do teclado uma casa, sem sair do quadro. */
export function moveCircuitoCursor(
  state: CircuitoState,
  dCol: number,
  dRow: number,
): CircuitoState {
  if (state.status !== "playing") return state;
  const col = Math.min(
    CIRCUITO_SIZE - 1,
    Math.max(0, (state.cursor % CIRCUITO_SIZE) + Math.max(-1, Math.min(1, dCol))),
  );
  const row = Math.min(
    CIRCUITO_SIZE - 1,
    Math.max(0, Math.floor(state.cursor / CIRCUITO_SIZE) + Math.max(-1, Math.min(1, dRow))),
  );
  const cursor = row * CIRCUITO_SIZE + col;
  if (cursor === state.cursor) return state;
  return { ...state, cursor };
}

/**
 * Energiza o quadro: se todas as lâmpadas acenderem, soma 200 e abre um quadro novo;
 * senão é curto-circuito (mais um erro; o 3º encerra a partida).
 */
export function energizeCircuito(
  state: CircuitoState,
  now: number,
  rng: CircuitoRng,
): { state: CircuitoState; events: CircuitoEvent[] } {
  if (state.status !== "playing") return { state, events: [] };
  if (isCircuitoSolved(state.tiles)) {
    const boards = state.boards + 1;
    const score = Math.min(CIRCUITO_MAX_SCORE, state.score + CIRCUITO_BOARD_POINTS);
    return {
      state: {
        ...state,
        tiles: generateCircuitoBoard(rng),
        boards,
        score,
        cursor: 0,
      },
      events: [{ type: "lit", points: CIRCUITO_BOARD_POINTS, board: boards }],
    };
  }
  const mistakes = state.mistakes + 1;
  const events: CircuitoEvent[] = [{ type: "short", mistakes }];
  if (mistakes >= CIRCUITO_MAX_MISTAKES) {
    events.push({ type: "finish" });
    return {
      state: {
        ...state,
        mistakes,
        status: "finished",
        finishedAt: now,
        finishReason: "mistakes",
        lastTickAt: now,
      },
      events,
    };
  }
  return { state: { ...state, mistakes }, events };
}

/** Avança o relógio: encerra sozinho ao completar 60 s. */
export function tickCircuito(
  state: CircuitoState,
  now: number,
): { state: CircuitoState; events: CircuitoEvent[] } {
  if (state.status !== "playing") return { state, events: [] };
  if (now - state.startedAt >= CIRCUITO_DURATION_MS) {
    return {
      state: {
        ...state,
        status: "finished",
        finishedAt: state.startedAt + CIRCUITO_DURATION_MS,
        finishReason: "time",
        lastTickAt: now,
      },
      events: [{ type: "finish" }],
    };
  }
  return { state: { ...state, lastTickAt: now }, events: [] };
}

/** Encerra a partida manualmente, mantendo pontos e duração reais. */
export function finishCircuito(
  state: CircuitoState,
  now: number,
): { state: CircuitoState; events: CircuitoEvent[] } {
  if (state.status !== "playing") return { state, events: [] };
  return {
    state: {
      ...state,
      status: "finished",
      finishedAt: Math.min(now, state.startedAt + CIRCUITO_DURATION_MS),
      finishReason: "manual",
      lastTickAt: now,
    },
    events: [{ type: "finish" }],
  };
}

export function resultOfCircuito(state: CircuitoState): CircuitoRunResult {
  return {
    score: state.score,
    boards: state.boards,
    mistakes: state.mistakes,
    durationMs: state.finishedAt > state.startedAt ? state.finishedAt - state.startedAt : 0,
  };
}
