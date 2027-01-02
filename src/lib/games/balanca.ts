import type { BalancaEvent } from "../../types/domain/games/balanca-event.js";
import type { BalancaFinishReason } from "../../types/domain/games/balanca-finish-reason.js";
import type { BalancaRng } from "../../types/domain/games/balanca-rng.js";
import type { BalancaRunResult } from "../../types/domain/games/balanca-run-result.js";
import type { BalancaState } from "../../types/domain/games/balanca-state.js";
import type { BalancaWeight } from "../../types/domain/games/balanca-weight.js";

/**
 * Balança: pesos caem sobre a tábua (posições e massas 1–3); mova o apoio com o dedo, o mouse
 * ou as setas para manter o torque perto de zero. Cada peso que fica equilibrado por 1,8 s some
 * e vale 50 pontos; a sobrevivência rende 10 pts/s. Se o torque passar do limite, a tábua desanda:
 * é um desequilíbrio (até 3, cada um custa uma vida e 1 faísca) e os pesos caem. Duração 60 s.
 */
export const BALANCA_MAX_SCORE = 10_000;
export const BALANCA_MAX_MISTAKES = 3;
export const BALANCA_DURATION_MS = 60_000;
export const BALANCA_DISTANCE_POINTS_PER_SEC = 10;
export const BALANCA_SETTLE_POINTS = 50;
export const BALANCA_SETTLE_MS = 1_800;
export const BALANCA_FALL_MS = 700;
export const BALANCA_FULCRUM_LIMIT = 0.7;
export const BALANCA_KEY_SPEED = 1.7;
export const BALANCA_TIP_LIMIT = 1.25;
export const BALANCA_FIRST_SPAWN_MS = 800;
export const BALANCA_SPAWN_MIN_MS = 1_500;
export const BALANCA_SPAWN_MAX_MS = 2_200;
export const BALANCA_TIP_RESPAWN_MS = 900;

const MAX_FRAME_MS = 250;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Deterministic mulberry32 RNG for tests; the game itself uses Math.random. */
export function createBalancaRng(seed: number): BalancaRng {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

function roll(rng: BalancaRng): number {
  return clamp(rng(), 0, 0.999999);
}

/** Torque resultante: soma de peso × distância ao apoio dos pesos já pousados. */
export function balanceTorque(weights: BalancaWeight[], fulcrum: number, now: number): number {
  let torque = 0;
  for (const weight of weights) {
    if (weight.landAt > now) continue;
    torque += weight.weight * (weight.x - fulcrum);
  }
  return torque;
}

export function idleBalanca(): BalancaState {
  return {
    status: "idle",
    fulcrum: 0,
    weights: [],
    nextWeightId: 1,
    nextSpawnAt: 0,
    settled: 0,
    mistakes: 0,
    bonusScore: 0,
    score: 0,
    startedAt: 0,
    finishedAt: 0,
    finishReason: null,
    lastTickAt: 0,
  };
}

export function startBalanca(now: number, _rng: BalancaRng): BalancaState {
  return {
    ...idleBalanca(),
    status: "playing",
    nextSpawnAt: now + BALANCA_FIRST_SPAWN_MS,
    startedAt: now,
    lastTickAt: now,
  };
}

/** Move o apoio diretamente para a posição pedida (limitada a ±0,7). */
export function setFulcrum(state: BalancaState, fulcrum: number): BalancaState {
  if (state.status !== "playing") return state;
  const next = clamp(fulcrum, -BALANCA_FULCRUM_LIMIT, BALANCA_FULCRUM_LIMIT);
  if (next === state.fulcrum) return state;
  return { ...state, fulcrum: next };
}

/** Teclado: empurra o apoio em uma direção (-1 esquerda, 1 direita) por dtMs. */
export function nudgeFulcrum(
  state: BalancaState,
  direction: -1 | 0 | 1,
  dtMs: number,
): BalancaState {
  if (state.status !== "playing" || direction === 0 || dtMs <= 0) return state;
  return setFulcrum(
    state,
    state.fulcrum + direction * BALANCA_KEY_SPEED * (clamp(dtMs, 0, MAX_FRAME_MS) / 1_000),
  );
}

/** Avança o relógio: gera pesos, marca pousos, estabiliza, cobra desequilíbrio e pontua. */
export function tickBalanca(
  state: BalancaState,
  now: number,
  rng: BalancaRng,
): { state: BalancaState; events: BalancaEvent[] } {
  if (state.status !== "playing") return { state, events: [] };
  const events: BalancaEvent[] = [];
  const elapsed = Math.max(0, now - state.startedAt);
  const dtMs = clamp(now - state.lastTickAt, 0, MAX_FRAME_MS);
  let weights = state.weights;
  let nextWeightId = state.nextWeightId;
  let nextSpawnAt = state.nextSpawnAt;
  let settled = state.settled;
  let mistakes = state.mistakes;
  let bonusScore = state.bonusScore;

  if (dtMs > 0) {
    if (now >= nextSpawnAt) {
      const id = nextWeightId;
      const weight = 1 + Math.floor(roll(rng) * 3);
      const x = -0.85 + roll(rng) * 1.7;
      const landAt = now + BALANCA_FALL_MS;
      weights = [...weights, { id, x, weight, landAt, landedAt: null }];
      nextWeightId += 1;
      nextSpawnAt =
        now + BALANCA_SPAWN_MIN_MS + roll(rng) * (BALANCA_SPAWN_MAX_MS - BALANCA_SPAWN_MIN_MS);
      events.push({ type: "spawn", id, x, weight });
    }

    const remaining: BalancaWeight[] = [];
    for (const weight of weights) {
      const current =
        weight.landedAt === null && now >= weight.landAt
          ? { ...weight, landedAt: weight.landAt }
          : weight;
      if (current.landedAt !== null && now >= current.landedAt + BALANCA_SETTLE_MS) {
        settled += 1;
        bonusScore += BALANCA_SETTLE_POINTS;
        events.push({
          type: "settle",
          id: current.id,
          points: BALANCA_SETTLE_POINTS,
          x: current.x,
          weight: current.weight,
        });
        continue;
      }
      remaining.push(current);
    }
    weights = remaining;

    const torque = balanceTorque(weights, state.fulcrum, now);
    if (Math.abs(torque) > BALANCA_TIP_LIMIT + 1e-9) {
      mistakes += 1;
      events.push({ type: "tip", mistakes, torque });
      weights = [];
      if (mistakes >= BALANCA_MAX_MISTAKES) {
        events.push({ type: "finish" });
        const scored = Math.min(
          BALANCA_MAX_SCORE,
          Math.floor(
            (Math.min(elapsed, BALANCA_DURATION_MS) * BALANCA_DISTANCE_POINTS_PER_SEC) / 1_000,
          ) + bonusScore,
        );
        return {
          state: {
            ...state,
            status: "finished",
            weights: [],
            nextWeightId,
            nextSpawnAt,
            settled,
            mistakes,
            bonusScore,
            score: scored,
            finishedAt: now,
            finishReason: "mistakes",
            lastTickAt: now,
          },
          events,
        };
      }
      nextSpawnAt = now + BALANCA_TIP_RESPAWN_MS;
    }
  }

  if (elapsed >= BALANCA_DURATION_MS) {
    events.push({ type: "finish" });
    return {
      state: {
        ...state,
        status: "finished",
        weights,
        nextWeightId,
        nextSpawnAt,
        settled,
        mistakes,
        bonusScore,
        score: Math.min(BALANCA_MAX_SCORE, 600 + bonusScore),
        finishedAt: state.startedAt + BALANCA_DURATION_MS,
        finishReason: "time",
        lastTickAt: now,
      },
      events,
    };
  }

  const scoredElapsed = Math.min(elapsed, BALANCA_DURATION_MS);
  const score = Math.min(
    BALANCA_MAX_SCORE,
    Math.floor((scoredElapsed * BALANCA_DISTANCE_POINTS_PER_SEC) / 1_000) + bonusScore,
  );
  return {
    state: {
      ...state,
      weights,
      nextWeightId,
      nextSpawnAt,
      settled,
      mistakes,
      bonusScore,
      score,
      lastTickAt: now,
    },
    events,
  };
}

/** Encerra a partida manualmente, mantendo pontos e duração reais. */
export function finishBalanca(
  state: BalancaState,
  now: number,
): { state: BalancaState; events: BalancaEvent[] } {
  if (state.status !== "playing") return { state, events: [] };
  return {
    state: {
      ...state,
      status: "finished",
      finishedAt: Math.min(now, state.startedAt + BALANCA_DURATION_MS),
      finishReason: "manual",
      lastTickAt: now,
    },
    events: [{ type: "finish" }],
  };
}

export function resultOfBalanca(state: BalancaState): BalancaRunResult {
  return {
    score: state.score,
    settled: state.settled,
    mistakes: state.mistakes,
    durationMs: state.finishedAt > state.startedAt ? state.finishedAt - state.startedAt : 0,
  };
}
