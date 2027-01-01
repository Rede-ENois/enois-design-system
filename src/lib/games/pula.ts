import type { PulaEntity } from "../../types/domain/games/pula-entity.js";
import type { PulaEvent } from "../../types/domain/games/pula-event.js";
import type { PulaFinishReason } from "../../types/domain/games/pula-finish-reason.js";
import type { PulaRng } from "../../types/domain/games/pula-rng.js";
import type { PulaRunResult } from "../../types/domain/games/pula-run-result.js";
import type { PulaState } from "../../types/domain/games/pula-state.js";

/**
 * Pula: corredor automático; pule (toque, clique, Espaço ou seta para cima) para passar por
 * obstáculos no chão, fique no chão para evitar as aves e colete moedas no pulo. A distância
 * rende 10 pts/s e cada moeda vale 100; cada tropeço custa uma vida (até 3) e 1 faísca do saldo.
 */
export const PULA_MAX_SCORE = 10_000;
export const PULA_MAX_MISTAKES = 3;
export const PULA_DURATION_MS = 60_000;
export const PULA_DISTANCE_POINTS_PER_SEC = 10;
export const PULA_COIN_POINTS = 100;
export const PULA_GROUND_Y = 0.82;
export const PULA_PLAYER_X = 0.22;
export const PULA_PLAYER_HALF_W = 0.035;
export const PULA_PLAYER_HALF_H = 0.04;
export const PULA_PLAYER_STAND_Y = PULA_GROUND_Y - PULA_PLAYER_HALF_H;
export const PULA_GRAVITY = 3.0;
export const PULA_JUMP_SPEED = 0.95;
export const PULA_BASE_SPEED = 0.42;
export const PULA_MAX_SPEED = 0.9;
export const PULA_SPEED_GAIN_PER_SEC = 0.008;
export const PULA_INVULNERABLE_MS = 1_200;
export const PULA_FIRST_OBSTACLE_MS = 1_300;
export const PULA_FIRST_COIN_MS = 1_600;
export const PULA_SPAWN_X = 1.08;
export const PULA_GROUND_OBSTACLE_W = 0.06;
export const PULA_GROUND_OBSTACLE_H = 0.085;
export const PULA_BIRD_W = 0.075;
export const PULA_BIRD_H = 0.055;
export const PULA_BIRD_Y = 0.6;
export const PULA_COIN_SIZE = 0.05;

const MAX_FRAME_MS = 100;
const SUBSTEP_MS = 16;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Deterministic mulberry32 RNG for tests; the game itself uses Math.random. */
export function createPulaRng(seed: number): PulaRng {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

function roll(rng: PulaRng): number {
  return clamp(rng(), 0, 0.999999);
}

/** Velocidade da rolagem (larguras de arena por segundo); sobe de 0,42 até 0,9 em 60 s. */
export function pulaSpeed(elapsedMs: number): number {
  const seconds = Math.max(0, elapsedMs) / 1_000;
  return Math.min(PULA_MAX_SPEED, PULA_BASE_SPEED + seconds * PULA_SPEED_GAIN_PER_SEC);
}

export function idlePula(): PulaState {
  return {
    status: "idle",
    playerY: PULA_PLAYER_STAND_Y,
    vy: 0,
    grounded: true,
    entities: [],
    nextEntityId: 1,
    nextObstacleAt: 0,
    nextCoinAt: 0,
    coins: 0,
    mistakes: 0,
    bonusScore: 0,
    score: 0,
    startedAt: 0,
    finishedAt: 0,
    finishReason: null,
    invulnerableUntil: 0,
    lastTickAt: 0,
  };
}

export function startPula(now: number, _rng: PulaRng): PulaState {
  return {
    ...idlePula(),
    status: "playing",
    nextObstacleAt: now + PULA_FIRST_OBSTACLE_MS,
    nextCoinAt: now + PULA_FIRST_COIN_MS,
    startedAt: now,
    lastTickAt: now,
  };
}

/** Pulo: só funciona com o corredor no chão. */
export function jumpPula(state: PulaState): { state: PulaState; events: PulaEvent[] } {
  if (state.status !== "playing" || !state.grounded) return { state, events: [] };
  return {
    state: {
      ...state,
      playerY: PULA_PLAYER_STAND_Y,
      vy: -PULA_JUMP_SPEED,
      grounded: false,
    },
    events: [{ type: "jump" }],
  };
}

function entityHalfSize(kind: PulaEntity["kind"]): { w: number; h: number } {
  if (kind === "obstacle") {
    return { w: PULA_GROUND_OBSTACLE_W / 2, h: PULA_GROUND_OBSTACLE_H / 2 };
  }
  if (kind === "bird") return { w: PULA_BIRD_W / 2, h: PULA_BIRD_H / 2 };
  return { w: PULA_COIN_SIZE / 2, h: PULA_COIN_SIZE / 2 };
}

function overlapsPlayer(entity: PulaEntity, playerY: number): boolean {
  const half = entityHalfSize(entity.kind);
  return (
    Math.abs(entity.x - PULA_PLAYER_X) <= PULA_PLAYER_HALF_W + half.w &&
    Math.abs(entity.y - playerY) <= PULA_PLAYER_HALF_H + half.h
  );
}

function spawnObstacle(state: PulaState, now: number, rng: PulaRng): PulaState {
  const elapsed = now - state.startedAt;
  const speed = pulaSpeed(elapsed);
  const bird = roll(rng) < 0.28;
  const y = bird ? PULA_BIRD_Y : PULA_GROUND_Y - PULA_GROUND_OBSTACLE_H / 2;
  const entity: PulaEntity = {
    id: state.nextEntityId,
    kind: bird ? "bird" : "obstacle",
    x: PULA_SPAWN_X,
    y,
    resolved: false,
  };
  const gap = 0.55 + roll(rng) * 0.45;
  const interval = clamp((gap / speed) * 1_000, 600, 3_500);
  return {
    ...state,
    entities: [...state.entities, entity],
    nextEntityId: state.nextEntityId + 1,
    nextObstacleAt: now + interval,
  };
}

function spawnCoin(state: PulaState, now: number, rng: PulaRng): PulaState {
  const entity: PulaEntity = {
    id: state.nextEntityId,
    kind: "coin",
    x: PULA_SPAWN_X,
    y: 0.57 + roll(rng) * 0.07,
    resolved: false,
  };
  const delay = 1_500 + roll(rng) * 1_100;
  return {
    ...state,
    entities: [...state.entities, entity],
    nextEntityId: state.nextEntityId + 1,
    nextCoinAt: now + delay,
  };
}

/** Avança a corrida: rolagem, pulo, spawns determinísticos, colisões, moedas e relógio. */
export function tickPula(
  state: PulaState,
  now: number,
  rng: PulaRng,
): { state: PulaState; events: PulaEvent[] } {
  if (state.status !== "playing") return { state, events: [] };
  const events: PulaEvent[] = [];
  const elapsed = Math.max(0, now - state.startedAt);
  const dtMs = clamp(now - state.lastTickAt, 0, MAX_FRAME_MS);
  let working: PulaState = state;

  if (dtMs > 0) {
    if (now >= working.nextObstacleAt) {
      working = spawnObstacle(working, now, rng);
    }
    if (now >= working.nextCoinAt) {
      working = spawnCoin(working, now, rng);
    }
    let playerY = working.playerY;
    let vy = working.vy;
    let grounded = working.grounded;
    let entities = working.entities;
    let coins = working.coins;
    let mistakes = working.mistakes;
    let bonusScore = working.bonusScore;
    let invulnerableUntil = working.invulnerableUntil;
    let finished = false;
    let finishReason: PulaFinishReason | null = null;
    let finishedAt = 0;
    const speed = pulaSpeed(elapsed);
    const steps = Math.max(1, Math.ceil(dtMs / SUBSTEP_MS));
    const dt = dtMs / 1_000 / steps;

    race: for (let step = 0; step < steps; step++) {
      if (!grounded) {
        vy += PULA_GRAVITY * dt;
        playerY += vy * dt;
        if (playerY >= PULA_PLAYER_STAND_Y) {
          playerY = PULA_PLAYER_STAND_Y;
          vy = 0;
          grounded = true;
        }
      }
      const moved: PulaEntity[] = [];
      for (const entity of entities) {
        if (entity.resolved) continue;
        const nextEntity = { ...entity, x: entity.x - speed * dt };
        if (nextEntity.x < -0.15) continue;
        if (overlapsPlayer(nextEntity, playerY)) {
          if (nextEntity.kind === "coin") {
            nextEntity.resolved = true;
            coins += 1;
            bonusScore += PULA_COIN_POINTS;
            events.push({
              type: "coin",
              points: PULA_COIN_POINTS,
              x: nextEntity.x,
              y: nextEntity.y,
            });
            continue;
          }
          if (now >= invulnerableUntil) {
            mistakes += 1;
            invulnerableUntil = now + PULA_INVULNERABLE_MS;
            nextEntity.resolved = true;
            events.push({
              type: "hit",
              mistakes,
              x: nextEntity.x,
              y: nextEntity.y,
            });
            if (mistakes >= PULA_MAX_MISTAKES) {
              finished = true;
              finishReason = "mistakes";
              finishedAt = now;
              events.push({ type: "finish" });
              break race;
            }
            continue;
          }
        }
        moved.push(nextEntity);
      }
      entities = moved;
    }

    const scoredElapsed = Math.min(elapsed, PULA_DURATION_MS);
    const score = Math.min(
      PULA_MAX_SCORE,
      Math.floor((scoredElapsed * PULA_DISTANCE_POINTS_PER_SEC) / 1_000) + bonusScore,
    );
    working = {
      ...working,
      entities,
      playerY,
      vy,
      grounded,
      coins,
      mistakes,
      bonusScore,
      invulnerableUntil,
      score,
      finishedAt: finished ? finishedAt : 0,
      finishReason: finished ? finishReason : working.finishReason,
      status: finished ? "finished" : "playing",
    };
    if (finished) {
      return { state: { ...working, lastTickAt: now }, events };
    }
  }

  if (elapsed >= PULA_DURATION_MS) {
    const finishedAt = working.startedAt + PULA_DURATION_MS;
    events.push({ type: "finish" });
    return {
      state: {
        ...working,
        status: "finished",
        finishedAt,
        finishReason: "time",
        score: Math.min(PULA_MAX_SCORE, 600 + working.bonusScore),
        lastTickAt: now,
      },
      events,
    };
  }

  return { state: { ...working, lastTickAt: now }, events };
}

/** Encerra a partida manualmente, mantendo pontos e duração reais. */
export function finishPula(
  state: PulaState,
  now: number,
): { state: PulaState; events: PulaEvent[] } {
  if (state.status !== "playing") return { state, events: [] };
  return {
    state: {
      ...state,
      status: "finished",
      finishedAt: Math.min(now, state.startedAt + PULA_DURATION_MS),
      finishReason: "manual",
      lastTickAt: now,
    },
    events: [{ type: "finish" }],
  };
}

export function resultOfPula(state: PulaState): PulaRunResult {
  return {
    score: state.score,
    coins: state.coins,
    mistakes: state.mistakes,
    durationMs: state.finishedAt > state.startedAt ? state.finishedAt - state.startedAt : 0,
  };
}
