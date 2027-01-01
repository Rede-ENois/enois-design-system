import type { DesviaEntity } from "../../types/domain/games/desvia-entity.js";
import type { DesviaEvent } from "../../types/domain/games/desvia-event.js";
import type { DesviaFinishReason } from "../../types/domain/games/desvia-finish-reason.js";
import type { DesviaRng } from "../../types/domain/games/desvia-rng.js";
import type { DesviaRunResult } from "../../types/domain/games/desvia-run-result.js";
import type { DesviaState } from "../../types/domain/games/desvia-state.js";

/**
 * Desvia: pilote a nave para desviar dos meteoros e pegar estrelas ao longo de uma rota de 45 s.
 * A pontuação vem da distância percorrida, das estrelas e dos rasantes perigosos; cada batida
 * custa uma vida (até 3) e encerra a viagem na terceira. Sem tempo ocioso: a rota termina sozinha
 * em 45 s ou no botão Encerrar.
 */
export const DESVIA_MAX_SCORE = 10_000;
export const DESVIA_MAX_MISTAKES = 3;
export const DESVIA_ROUTE_MS = 45_000;
export const DESVIA_SHIP_Y = 0.84;
export const DESVIA_SHIP_MARGIN = 0.08;
export const DESVIA_SHIP_SPEED = 2.1;
export const DESVIA_DISTANCE_POINTS_PER_SEC = 16;
export const DESVIA_STAR_POINTS = 60;
export const DESVIA_NEAR_MISS_POINTS = 25;
export const DESVIA_COLLISION_WIDTH = 0.095;
export const DESVIA_NEAR_MISS_WIDTH = 0.2;
export const DESVIA_STAR_CATCH_WIDTH = 0.11;
export const DESVIA_HIT_INVULNERABLE_MS = 1_100;
export const DESVIA_FIRST_METEOR_MS = 700;
export const DESVIA_FIRST_STAR_MS = 1_500;

const MAX_FRAME_MS = 120;
const METEOR_SPAWN_Y = -0.05;
const ENTITY_OFF_Y = 1.12;

/** Deterministic mulberry32 RNG for tests; the game itself uses Math.random. */
export function createDesviaRng(seed: number): DesviaRng {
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

function roll(rng: DesviaRng): number {
  return clamp(rng(), 0, 0.999999);
}

/** Intervalo entre meteoros: aperta com o tempo, com piso para continuar justo. */
export function desviaMeteorIntervalMs(elapsedMs: number): number {
  const seconds = Math.max(0, elapsedMs) / 1_000;
  return Math.max(430, 920 - seconds * 10.5);
}

/** Velocidade dos meteoros (alturas de arena por segundo): sobe até 0,62. */
export function desviaMeteorSpeed(elapsedMs: number): number {
  const seconds = Math.max(0, elapsedMs) / 1_000;
  return Math.min(0.62, 0.3 + seconds * 0.0065);
}

/** Velocidade das estrelas: bem mais mansa que os meteoros para dar tempo de perseguir. */
export function desviaStarSpeed(elapsedMs: number): number {
  const seconds = Math.max(0, elapsedMs) / 1_000;
  return Math.min(0.34, 0.2 + seconds * 0.002);
}

function createMeteor(id: number, now: number, elapsed: number, rng: DesviaRng): DesviaEntity {
  const fast = elapsed >= 10_000 && roll(rng) < 0.22;
  const x = 0.09 + roll(rng) * 0.82;
  const jitter = 0.88 + roll(rng) * 0.24;
  return {
    id,
    kind: "meteor",
    x,
    y: METEOR_SPAWN_Y,
    speed: desviaMeteorSpeed(elapsed) * (fast ? 1.35 : 1) * jitter,
    fast,
    resolved: false,
    spawnedAt: now,
  };
}

function createStar(id: number, now: number, elapsed: number, rng: DesviaRng): DesviaEntity {
  const x = 0.12 + roll(rng) * 0.76;
  const jitter = 0.9 + roll(rng) * 0.2;
  return {
    id,
    kind: "star",
    x,
    y: METEOR_SPAWN_Y,
    speed: desviaStarSpeed(elapsed) * jitter,
    fast: false,
    resolved: false,
    spawnedAt: now,
  };
}

function meteorDelay(rng: DesviaRng, elapsed: number): number {
  return desviaMeteorIntervalMs(elapsed) * (0.82 + roll(rng) * 0.36);
}

function starDelay(rng: DesviaRng): number {
  return 1_700 + roll(rng) * 900;
}

export function idleDesvia(): DesviaState {
  return {
    status: "idle",
    shipX: 0.5,
    steer: 0,
    entities: [],
    nextEntityId: 1,
    nextMeteorAt: 0,
    nextStarAt: 0,
    meteorCount: 0,
    starSpawnCount: 0,
    stars: 0,
    nearMisses: 0,
    mistakes: 0,
    bonusScore: 0,
    score: 0,
    startedAt: 0,
    finishedAt: 0,
    invulnerableUntil: 0,
    finishReason: null,
    lastTickAt: 0,
  };
}

export function startDesvia(now: number, _rng: DesviaRng): DesviaState {
  return {
    ...idleDesvia(),
    status: "playing",
    nextMeteorAt: now + DESVIA_FIRST_METEOR_MS,
    nextStarAt: now + DESVIA_FIRST_STAR_MS,
    startedAt: now,
    lastTickAt: now,
  };
}

/** Move a nave direto para a posição horizontal apontada (dedo/mouse). */
export function pointDesvia(state: DesviaState, x: number): DesviaState {
  if (state.status !== "playing") return state;
  const shipX = clamp(x, DESVIA_SHIP_MARGIN, 1 - DESVIA_SHIP_MARGIN);
  if (shipX === state.shipX && state.steer === 0) return state;
  return { ...state, shipX, steer: 0 };
}

/** Teclado: -1 para a esquerda, 1 para a direita, 0 solta. */
export function steerDesvia(state: DesviaState, direction: -1 | 0 | 1): DesviaState {
  if (state.status !== "playing") return state;
  if (state.steer === direction) return state;
  return { ...state, steer: direction };
}

/**
 * Avança o relógio: move a nave pelo leque do teclado, faz meteoros e estrelas caírem, resolve
 * coleções/rasantes/batidas na faixa da nave e encerra na terceira batida ou no fim da rota.
 */
export function tickDesvia(
  state: DesviaState,
  now: number,
  rng: DesviaRng,
): { state: DesviaState; events: DesviaEvent[] } {
  if (state.status !== "playing") return { state, events: [] };
  const events: DesviaEvent[] = [];
  const elapsed = Math.max(0, now - state.startedAt);
  const dtMs = clamp(now - state.lastTickAt, 0, MAX_FRAME_MS);
  let shipX = state.shipX;
  if (state.steer !== 0 && dtMs > 0) {
    shipX = clamp(
      shipX + state.steer * DESVIA_SHIP_SPEED * (dtMs / 1_000),
      DESVIA_SHIP_MARGIN,
      1 - DESVIA_SHIP_MARGIN,
    );
  }

  let nextEntityId = state.nextEntityId;
  let nextMeteorAt = state.nextMeteorAt;
  let nextStarAt = state.nextStarAt;
  let meteorCount = state.meteorCount;
  let starSpawnCount = state.starSpawnCount;

  const entities = state.entities.map((entity) => ({
    ...entity,
    y: entity.y + entity.speed * (dtMs / 1_000),
  }));

  if (now >= nextMeteorAt) {
    entities.push(createMeteor(nextEntityId++, now, elapsed, rng));
    meteorCount += 1;
    nextMeteorAt = now + meteorDelay(rng, elapsed);
  }
  if (now >= nextStarAt) {
    entities.push(createStar(nextEntityId++, now, elapsed, rng));
    starSpawnCount += 1;
    nextStarAt = now + starDelay(rng);
  }

  let stars = state.stars;
  let nearMisses = state.nearMisses;
  let mistakes = state.mistakes;
  let bonusScore = state.bonusScore;
  let invulnerableUntil = state.invulnerableUntil;
  let finished = false;
  let finishReason: DesviaFinishReason | null = null;
  let finishedAt = 0;
  const kept: DesviaEntity[] = [];

  for (const entity of entities) {
    if (entity.y > ENTITY_OFF_Y) continue;
    if (finished) {
      kept.push(entity);
      continue;
    }
    if (entity.resolved || entity.y < DESVIA_SHIP_Y) {
      kept.push(entity);
      continue;
    }
    const dx = Math.abs(entity.x - shipX);
    if (entity.kind === "star") {
      if (dx <= DESVIA_STAR_CATCH_WIDTH + 1e-9) {
        stars += 1;
        bonusScore += DESVIA_STAR_POINTS;
        events.push({
          type: "collect",
          points: DESVIA_STAR_POINTS,
          x: entity.x,
          y: DESVIA_SHIP_Y,
        });
        continue;
      }
      kept.push({ ...entity, resolved: true });
      continue;
    }
    if (now < invulnerableUntil) {
      kept.push({ ...entity, resolved: true });
      continue;
    }
    if (dx <= DESVIA_COLLISION_WIDTH + 1e-9) {
      mistakes += 1;
      invulnerableUntil = now + DESVIA_HIT_INVULNERABLE_MS;
      events.push({ type: "hit", mistakes, x: entity.x, y: DESVIA_SHIP_Y });
      if (mistakes >= DESVIA_MAX_MISTAKES) {
        finished = true;
        finishReason = "mistakes";
        finishedAt = now;
      }
      continue;
    }
    if (dx <= DESVIA_NEAR_MISS_WIDTH + 1e-9) {
      nearMisses += 1;
      bonusScore += DESVIA_NEAR_MISS_POINTS;
      events.push({
        type: "nearMiss",
        points: DESVIA_NEAR_MISS_POINTS,
        x: entity.x,
        y: DESVIA_SHIP_Y,
      });
    }
    kept.push({ ...entity, resolved: true });
  }

  if (!finished && elapsed >= DESVIA_ROUTE_MS) {
    finished = true;
    finishReason = "route";
    finishedAt = state.startedAt + DESVIA_ROUTE_MS;
  }

  const scoredElapsed = Math.min(elapsed, DESVIA_ROUTE_MS);
  const base = Math.floor((scoredElapsed * DESVIA_DISTANCE_POINTS_PER_SEC) / 1_000);
  const score = Math.min(DESVIA_MAX_SCORE, base + bonusScore);
  if (finished) events.push({ type: "finish" });

  return {
    state: {
      ...state,
      status: finished ? "finished" : "playing",
      shipX,
      entities: kept,
      nextEntityId,
      nextMeteorAt,
      nextStarAt,
      meteorCount,
      starSpawnCount,
      stars,
      nearMisses,
      mistakes,
      bonusScore,
      score,
      finishedAt: finished ? finishedAt : 0,
      finishReason: finished ? finishReason : state.finishReason,
      invulnerableUntil,
      lastTickAt: now,
    },
    events,
  };
}

/** Encerra a viagem manualmente, mantendo pontos e duração reais. */
export function finishDesvia(
  state: DesviaState,
  now: number,
): { state: DesviaState; events: DesviaEvent[] } {
  if (state.status !== "playing") return { state, events: [] };
  const elapsed = Math.min(Math.max(0, now - state.startedAt), DESVIA_ROUTE_MS);
  const base = Math.floor((elapsed * DESVIA_DISTANCE_POINTS_PER_SEC) / 1_000);
  return {
    state: {
      ...state,
      status: "finished",
      score: Math.min(DESVIA_MAX_SCORE, base + state.bonusScore),
      finishedAt: now,
      finishReason: "manual",
      steer: 0,
      lastTickAt: now,
    },
    events: [{ type: "finish" }],
  };
}

export function resultOfDesvia(state: DesviaState): DesviaRunResult {
  return {
    score: state.score,
    stars: state.stars,
    nearMisses: state.nearMisses,
    mistakes: state.mistakes,
    durationMs: state.finishedAt > state.startedAt ? state.finishedAt - state.startedAt : 0,
  };
}
