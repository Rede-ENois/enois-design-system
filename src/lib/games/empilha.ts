import type { EmpilhaBlock } from "../../types/domain/games/empilha-block.js";
import type { EmpilhaEvent } from "../../types/domain/games/empilha-event.js";
import type { EmpilhaRng } from "../../types/domain/games/empilha-rng.js";
import type { EmpilhaRunResult } from "../../types/domain/games/empilha-run-result.js";
import type { EmpilhaState } from "../../types/domain/games/empilha-state.js";

/** Empilha: blocos deslizam e você solta na hora certa; 3 blocos perdidos encerram a torre. */
export const EMPILHA_MAX_SCORE = 20_000;
export const EMPILHA_MAX_MISTAKES = 3;
export const EMPILHA_START_WIDTH = 0.42;
export const EMPILHA_MIN_WIDTH = 0.1;
export const EMPILHA_START_SPEED = 0.55;
export const EMPILHA_SPEED_STEP = 0.035;
export const EMPILHA_MAX_SPEED = 1.8;
export const EMPILHA_PERFECT_TOLERANCE = 0.022;
export const EMPILHA_COLORS = 6;
/** Teto por quadro: 250 ms como no Desvia, para 4–120 FPS jogarem no mesmo ritmo. */
export const EMPILHA_MAX_FRAME_MS = 250;

/** RNG determinístico (mulberry32) para testes; o jogo usa Math.random. */
export function createEmpilhaRng(seed: number): EmpilhaRng {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function empilhaSpeed(placed: number): number {
  return Math.min(EMPILHA_MAX_SPEED, EMPILHA_START_SPEED + placed * EMPILHA_SPEED_STEP);
}

function movingRange(width: number): { min: number; max: number } {
  const min = width / 2;
  return { min, max: 1 - min };
}

function sideStart(width: number, rng: EmpilhaRng): { x: number; direction: 1 | -1 } {
  const fromLeft = rng() < 0.5;
  const range = movingRange(width);
  return fromLeft ? { x: range.min, direction: 1 } : { x: range.max, direction: -1 };
}

export function idleEmpilha(): EmpilhaState {
  return {
    status: "idle",
    blocks: [],
    towerX: 0.5,
    width: EMPILHA_START_WIDTH,
    movingX: 0.5,
    direction: 1,
    blockColor: 1,
    blockIndex: 1,
    nextBlockId: 1,
    score: 0,
    combo: 0,
    bestCombo: 0,
    placed: 0,
    perfects: 0,
    misses: 0,
    startedAt: 0,
    finishedAt: 0,
    lastTickAt: 0,
  };
}

export function startEmpilha(now: number, rng: EmpilhaRng): EmpilhaState {
  const base: EmpilhaBlock = { id: 1, x: 0.5, width: EMPILHA_START_WIDTH, color: 0 };
  const start = sideStart(EMPILHA_START_WIDTH, rng);
  return {
    status: "playing",
    blocks: [base],
    towerX: base.x,
    width: base.width,
    movingX: start.x,
    direction: start.direction,
    blockColor: 1,
    blockIndex: 1,
    nextBlockId: 2,
    score: 0,
    combo: 0,
    bestCombo: 0,
    placed: 0,
    perfects: 0,
    misses: 0,
    startedAt: now,
    finishedAt: 0,
    lastTickAt: now,
  };
}

/** Move o bloco deslizante de um lado ao outro, quicando nas bordas. */
export function tickEmpilha(
  state: EmpilhaState,
  now: number,
  _rng: EmpilhaRng,
): { state: EmpilhaState; events: EmpilhaEvent[] } {
  if (state.status !== "playing") return { state, events: [] };
  const dtMs = clamp(now - state.lastTickAt, 0, EMPILHA_MAX_FRAME_MS);
  if (dtMs <= 0) return { state, events: [] };
  const speed = empilhaSpeed(state.placed);
  const range = movingRange(state.width);
  let x = state.movingX + state.direction * speed * (dtMs / 1_000);
  let direction = state.direction;
  if (x < range.min) {
    x = range.min + (range.min - x);
    direction = 1;
  } else if (x > range.max) {
    x = range.max - (x - range.max);
    direction = -1;
  }
  if (x < range.min) x = range.min;
  if (x > range.max) x = range.max;
  return { state: { ...state, movingX: x, direction, lastTickAt: now }, events: [] };
}

/** Solta o bloco: encaixa, apara a sobra ou perde uma vida se não tocar a torre. */
export function dropEmpilha(
  state: EmpilhaState,
  now: number,
  rng: EmpilhaRng,
): { state: EmpilhaState; events: EmpilhaEvent[] } {
  const evolved = tickEmpilha(state, now, rng);
  const current = evolved.state;
  if (current.status !== "playing") return { state: current, events: [] };

  const dx = Math.abs(current.movingX - current.towerX);
  const overlap = current.width - dx;
  if (overlap <= 0) {
    const misses = current.misses + 1;
    const events: EmpilhaEvent[] = [{ type: "miss", x: current.movingX, misses }];
    if (misses >= EMPILHA_MAX_MISTAKES) {
      events.push({ type: "finish" });
      return {
        state: {
          ...current,
          misses,
          combo: 0,
          status: "finished",
          finishedAt: now,
          lastTickAt: now,
        },
        events,
      };
    }
    const nextStart = sideStart(current.width, rng);
    return {
      state: {
        ...current,
        misses,
        combo: 0,
        movingX: nextStart.x,
        direction: nextStart.direction,
        lastTickAt: now,
      },
      events,
    };
  }

  const perfect = dx <= EMPILHA_PERFECT_TOLERANCE;
  let width: number;
  let towerX: number;
  let points: number;
  let combo: number;
  if (perfect) {
    width = current.width;
    towerX = current.towerX;
    combo = current.combo + 1;
    points = 100 + Math.min(current.combo, 10) * 10;
  } else {
    width = Math.max(EMPILHA_MIN_WIDTH, overlap);
    towerX = (current.movingX + current.towerX) / 2;
    combo = 0;
    points = Math.max(20, Math.round(100 * (overlap / current.width)));
  }
  const placed = current.placed + 1;
  const score = Math.min(EMPILHA_MAX_SCORE, current.score + points);
  const block: EmpilhaBlock = {
    id: current.nextBlockId,
    x: towerX,
    width,
    color: current.blockColor,
  };
  const events: EmpilhaEvent[] = [
    { type: "place", x: current.movingX, points, perfect, combo, score },
  ];
  const nextStart = sideStart(width, rng);
  return {
    state: {
      ...current,
      blocks: [...current.blocks, block],
      towerX,
      width,
      movingX: nextStart.x,
      direction: nextStart.direction,
      blockColor: (current.blockColor + 1) % EMPILHA_COLORS,
      blockIndex: current.blockIndex + 1,
      nextBlockId: current.nextBlockId + 1,
      score,
      combo,
      bestCombo: Math.max(current.bestCombo, combo),
      placed,
      perfects: current.perfects + (perfect ? 1 : 0),
      lastTickAt: now,
    },
    events,
  };
}

/** Encerra a torre quando a pessoa quer (sem zerar as faíscas já ganhas). */
export function finishEmpilha(
  state: EmpilhaState,
  now: number,
): { state: EmpilhaState; events: EmpilhaEvent[] } {
  if (state.status !== "playing") return { state, events: [] };
  return {
    state: { ...state, status: "finished", finishedAt: now, lastTickAt: now },
    events: [{ type: "finish" }],
  };
}

export function resultOfEmpilha(state: EmpilhaState): EmpilhaRunResult {
  return {
    score: state.score,
    placed: state.placed,
    perfects: state.perfects,
    mistakes: state.misses,
    bestCombo: state.bestCombo,
    durationMs: state.finishedAt > state.startedAt ? state.finishedAt - state.startedAt : 0,
  };
}

export function accuracyOfEmpilha(state: Pick<EmpilhaState, "placed" | "misses">): number {
  const total = state.placed + state.misses;
  return total === 0 ? 0 : Math.round((state.placed / total) * 100);
}
