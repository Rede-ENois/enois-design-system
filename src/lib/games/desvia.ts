import type { DesviaArena } from "../../types/domain/games/desvia-arena.js";
import type { DesviaEntity } from "../../types/domain/games/desvia-entity.js";
import type { DesviaEvent } from "../../types/domain/games/desvia-event.js";
import type { DesviaFinishReason } from "../../types/domain/games/desvia-finish-reason.js";
import type { DesviaRng } from "../../types/domain/games/desvia-rng.js";
import type { DesviaRunResult } from "../../types/domain/games/desvia-run-result.js";
import type { DesviaState } from "../../types/domain/games/desvia-state.js";
import type { DesviaWork } from "../../types/domain/games/desvia-work.js";

/**
 * Desvia: pilote a nave para desviar dos meteoros e pegar estrelas ao longo de uma rota de 45 s.
 * A pontuação vem da distância percorrida, das estrelas e dos rasantes perigosos; cada batida
 * custa uma vida (até 3) e encerra a viagem na terceira. Sem tempo ocioso: a rota termina sozinha
 * em 45 s ou no botão Encerrar.
 *
 * Colisão: as hitboxes são círculos em pixels CSS, menores que os sprites (estilo bullet hell) e
 * independentes da resolução da arena. O motor recebe as dimensões renderizadas da arena para
 * converter as posições normalizadas em pixels; sem elas, usa a arena de referência 500×460.
 *
 * Movimento: 2D (horizontal e vertical) com velocidade limitada, aceleração/desaceleração
 * exponenciais em delta time e diagonal normalizada (mesma velocidade em qualquer direção).
 */
export const DESVIA_MAX_SCORE = 10_000;
export const DESVIA_MAX_MISTAKES = 3;
export const DESVIA_ROUTE_MS = 45_000;
export const DESVIA_SHIP_Y = 0.84;
export const DESVIA_SHIP_Y_MIN = 0.55;
export const DESVIA_SHIP_Y_MAX = 0.92;
export const DESVIA_SHIP_MARGIN = 0.08;
export const DESVIA_SHIP_SPEED = 0.92;
export const DESVIA_SHIP_ACCEL_TAU_MS = 55;
export const DESVIA_SHIP_BRAKE_TAU_MS = 40;
export const DESVIA_DISTANCE_POINTS_PER_SEC = 16;
export const DESVIA_STAR_POINTS = 60;
export const DESVIA_NEAR_MISS_POINTS = 25;
export const DESVIA_HIT_INVULNERABLE_MS = 1_100;
export const DESVIA_FIRST_METEOR_MS = 700;
export const DESVIA_FIRST_STAR_MS = 1_500;

/** Hitboxes físicas em pixels CSS (referência: sprites de 36 px da nave, 30 px e 24 px de meteoro). */
export const DESVIA_SHIP_HITBOX_RADIUS_PX = 10;
export const DESVIA_METEOR_HITBOX_RADIUS_PX = 11;
export const DESVIA_FAST_METEOR_HITBOX_RADIUS_PX = 8;
export const DESVIA_STAR_CATCH_RADIUS_PX = 14;
export const DESVIA_NEAR_MISS_GAP_PX = 18;

/** Tamanho usado quando a view ainda não mediu a arena (SSR, testes puros). */
export const DESVIA_REFERENCE_WIDTH_PX = 500;
export const DESVIA_REFERENCE_HEIGHT_PX = 460;

export const DESVIA_MAX_FRAME_MS = 250;
export const DESVIA_SUBSTEP_MS = 8;

/**
 * Valores antigos em fração da largura da arena. Ficam exportados por compatibilidade, mas não
 * são mais usados na colisão: eles cresciam com a largura da tela e geravam batidas fantasmas no
 * desktop. A colisão agora usa as hitboxes em pixels acima.
 */
export const DESVIA_COLLISION_WIDTH = 0.095;
export const DESVIA_NEAR_MISS_WIDTH = 0.2;
export const DESVIA_STAR_CATCH_WIDTH = 0.11;

const METEOR_SPAWN_Y = -0.05;
const ENTITY_OFF_Y = 1.12;
const DRIFT_MIN_X = 0.06;
const DRIFT_MAX_X = 0.94;
const DRIFT_START_MS = 14_000;
const DRIFT_CHANCE = 0.3;
const FAST_START_MS = 10_000;
const FAST_CHANCE = 0.22;
const FAST_SPEED_MULT = 1.28;
const SHIP_ACCEL_TAU_S = DESVIA_SHIP_ACCEL_TAU_MS / 1_000;
const SHIP_BRAKE_TAU_S = DESVIA_SHIP_BRAKE_TAU_MS / 1_000;
const SHIP_RADIUS_SQ = DESVIA_SHIP_HITBOX_RADIUS_PX * DESVIA_SHIP_HITBOX_RADIUS_PX;
const STAR_CATCH_SUM_PX = DESVIA_SHIP_HITBOX_RADIUS_PX + DESVIA_STAR_CATCH_RADIUS_PX;
const STAR_CATCH_SUM_SQ = STAR_CATCH_SUM_PX * STAR_CATCH_SUM_PX;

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

function arenaSize(arena?: DesviaArena): { width: number; height: number } {
  const width =
    arena && Number.isFinite(arena.width) && arena.width > 0
      ? arena.width
      : DESVIA_REFERENCE_WIDTH_PX;
  const height =
    arena && Number.isFinite(arena.height) && arena.height > 0
      ? arena.height
      : DESVIA_REFERENCE_HEIGHT_PX;
  return { width, height };
}

function meteorRadiusPx(fast: boolean): number {
  return fast ? DESVIA_FAST_METEOR_HITBOX_RADIUS_PX : DESVIA_METEOR_HITBOX_RADIUS_PX;
}

/** Intervalo entre meteoros: aperta com o tempo, com piso para continuar justo. */
export function desviaMeteorIntervalMs(elapsedMs: number): number {
  const seconds = Math.max(0, elapsedMs) / 1_000;
  return Math.max(360, 780 - seconds * 11);
}

/** Velocidade dos meteoros (alturas de arena por segundo): sobe até 0,70. */
export function desviaMeteorSpeed(elapsedMs: number): number {
  const seconds = Math.max(0, elapsedMs) / 1_000;
  return Math.min(0.7, 0.34 + seconds * 0.0075);
}

/** Velocidade das estrelas: bem mais mansa que os meteoros para dar tempo de perseguir. */
export function desviaStarSpeed(elapsedMs: number): number {
  const seconds = Math.max(0, elapsedMs) / 1_000;
  return Math.min(0.34, 0.2 + seconds * 0.002);
}

function createMeteor(id: number, spawnAt: number, elapsed: number, rng: DesviaRng): DesviaEntity {
  const fast = elapsed >= FAST_START_MS && roll(rng) < FAST_CHANCE;
  const x = 0.09 + roll(rng) * 0.82;
  const jitter = 0.88 + roll(rng) * 0.24;
  const meteor: DesviaEntity = {
    id,
    kind: "meteor",
    x,
    y: METEOR_SPAWN_Y,
    speed: desviaMeteorSpeed(elapsed) * (fast ? FAST_SPEED_MULT : 1) * jitter,
    fast,
    resolved: false,
    spawnedAt: spawnAt,
  };
  if (elapsed >= DRIFT_START_MS && roll(rng) < DRIFT_CHANCE) {
    const magnitude = 0.045 + roll(rng) * 0.05;
    meteor.drift = roll(rng) < 0.5 ? -magnitude : magnitude;
  }
  return meteor;
}

function createStar(id: number, spawnAt: number, elapsed: number, rng: DesviaRng): DesviaEntity {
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
    spawnedAt: spawnAt,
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
    shipY: DESVIA_SHIP_Y,
    steer: 0,
    steerY: 0,
    vx: 0,
    vy: 0,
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

/**
 * Move a nave direto para a posição apontada (dedo/mouse). `y` é opcional para manter a chamada
 * antiga (só horizontal) compatível; quando informado, fica limitado à faixa jogável vertical.
 */
export function pointDesvia(state: DesviaState, x: number, y?: number): DesviaState {
  if (state.status !== "playing") return state;
  const shipX = clamp(x, DESVIA_SHIP_MARGIN, 1 - DESVIA_SHIP_MARGIN);
  const shipY =
    y !== undefined && Number.isFinite(y)
      ? clamp(y, DESVIA_SHIP_Y_MIN, DESVIA_SHIP_Y_MAX)
      : (state.shipY ?? DESVIA_SHIP_Y);
  if (
    shipX === state.shipX &&
    shipY === (state.shipY ?? DESVIA_SHIP_Y) &&
    state.steer === 0 &&
    (state.steerY ?? 0) === 0 &&
    (state.vx ?? 0) === 0 &&
    (state.vy ?? 0) === 0
  ) {
    return state;
  }
  return { ...state, shipX, shipY, steer: 0, steerY: 0, vx: 0, vy: 0 };
}

/** Teclado: -1 para a esquerda, 1 para a direita, 0 solta. */
export function steerDesvia(state: DesviaState, direction: -1 | 0 | 1): DesviaState {
  if (state.status !== "playing") return state;
  if (state.steer === direction) return state;
  return { ...state, steer: direction };
}

/** Teclado vertical: -1 para cima, 1 para baixo, 0 solta. */
export function steerDesviaY(state: DesviaState, direction: -1 | 0 | 1): DesviaState {
  if (state.status !== "playing") return state;
  if ((state.steerY ?? 0) === direction) return state;
  return { ...state, steerY: direction };
}

function stepShip(
  work: DesviaWork,
  steerX: -1 | 0 | 1,
  steerY: -1 | 0 | 1,
  dt: number,
  width: number,
  height: number,
): void {
  let inputX = steerX;
  let inputY = steerY;
  if (inputX !== 0 && inputY !== 0) {
    inputX = inputX * Math.SQRT1_2;
    inputY = inputY * Math.SQRT1_2;
  }
  const targetVx = inputX * DESVIA_SHIP_SPEED;
  const targetVy = inputY * DESVIA_SHIP_SPEED * (width / height);
  const tauX = inputX !== 0 ? SHIP_ACCEL_TAU_S : SHIP_BRAKE_TAU_S;
  const tauY = inputY !== 0 ? SHIP_ACCEL_TAU_S : SHIP_BRAKE_TAU_S;
  const previousVx = work.vx;
  const previousVy = work.vy;
  work.vx += (targetVx - work.vx) * (1 - Math.exp(-dt / tauX));
  work.vy += (targetVy - work.vy) * (1 - Math.exp(-dt / tauY));

  let nextX = work.shipX + ((previousVx + work.vx) / 2) * dt;
  if (nextX <= DESVIA_SHIP_MARGIN) {
    nextX = DESVIA_SHIP_MARGIN;
    work.vx = Math.max(0, work.vx);
  } else if (nextX >= 1 - DESVIA_SHIP_MARGIN) {
    nextX = 1 - DESVIA_SHIP_MARGIN;
    work.vx = Math.min(0, work.vx);
  }
  work.shipX = nextX;

  let nextY = work.shipY + ((previousVy + work.vy) / 2) * dt;
  if (nextY <= DESVIA_SHIP_Y_MIN) {
    nextY = DESVIA_SHIP_Y_MIN;
    work.vy = Math.max(0, work.vy);
  } else if (nextY >= DESVIA_SHIP_Y_MAX) {
    nextY = DESVIA_SHIP_Y_MAX;
    work.vy = Math.min(0, work.vy);
  }
  work.shipY = nextY;
}

function stepEntities(work: DesviaWork, dt: number): void {
  for (const entity of work.entities) {
    entity.y += entity.speed * dt;
    if (entity.drift) {
      entity.x += entity.drift * dt;
      if (entity.x <= DRIFT_MIN_X) {
        entity.x = DRIFT_MIN_X + (DRIFT_MIN_X - entity.x);
        entity.drift = Math.abs(entity.drift);
      } else if (entity.x >= DRIFT_MAX_X) {
        entity.x = DRIFT_MAX_X - (entity.x - DRIFT_MAX_X);
        entity.drift = -Math.abs(entity.drift);
      }
      entity.x = clamp(entity.x, DRIFT_MIN_X, DRIFT_MAX_X);
    }
  }
}

function spawnDue(work: DesviaWork, simTime: number, startedAt: number, rng: DesviaRng): void {
  while (work.nextMeteorAt <= simTime) {
    const spawnAt = work.nextMeteorAt;
    const elapsed = Math.max(0, spawnAt - startedAt);
    work.entities.push(createMeteor(work.nextEntityId, spawnAt, elapsed, rng));
    work.nextEntityId += 1;
    work.meteorCount += 1;
    work.nextMeteorAt = spawnAt + meteorDelay(rng, elapsed);
  }
  while (work.nextStarAt <= simTime) {
    const spawnAt = work.nextStarAt;
    const elapsed = Math.max(0, spawnAt - startedAt);
    work.entities.push(createStar(work.nextEntityId, spawnAt, elapsed, rng));
    work.nextEntityId += 1;
    work.starSpawnCount += 1;
    work.nextStarAt = spawnAt + starDelay(rng);
  }
}

function resolveCollisions(
  work: DesviaWork,
  simTime: number,
  width: number,
  height: number,
  events: DesviaEvent[],
): void {
  const shipPxX = work.shipX * width;
  const shipPxY = work.shipY * height;
  const kept: DesviaEntity[] = [];
  for (const entity of work.entities) {
    if (entity.y > ENTITY_OFF_Y) continue;
    if (work.finished) {
      kept.push(entity);
      continue;
    }
    const entityPxX = entity.x * width;
    const entityPxY = entity.y * height;
    const dx = entityPxX - shipPxX;
    const dy = entityPxY - shipPxY;
    const distanceSq = dx * dx + dy * dy;

    if (entity.kind === "star") {
      if (!entity.resolved) {
        if (distanceSq <= STAR_CATCH_SUM_SQ) {
          work.stars += 1;
          work.bonusScore += DESVIA_STAR_POINTS;
          events.push({
            type: "collect",
            points: DESVIA_STAR_POINTS,
            x: entity.x,
            y: work.shipY,
          });
          continue;
        }
        if (entity.y >= work.shipY) {
          entity.resolved = true;
        }
      }
      kept.push(entity);
      continue;
    }

    const radius = meteorRadiusPx(entity.fast);
    const hitSum = DESVIA_SHIP_HITBOX_RADIUS_PX + radius;
    const nearSum = hitSum + DESVIA_NEAR_MISS_GAP_PX;
    const invulnerable = simTime < work.invulnerableUntil;
    if (!invulnerable && distanceSq <= hitSum * hitSum) {
      work.mistakes += 1;
      work.invulnerableUntil = simTime + DESVIA_HIT_INVULNERABLE_MS;
      events.push({ type: "hit", mistakes: work.mistakes, x: entity.x, y: work.shipY });
      if (work.mistakes >= DESVIA_MAX_MISTAKES) {
        work.finished = true;
        work.finishReason = "mistakes";
        work.finishedAt = simTime;
      }
      continue;
    }
    if (invulnerable && !entity.resolved && distanceSq <= hitSum * hitSum) {
      entity.resolved = true;
    }
    if (!entity.resolved && entity.y >= work.shipY) {
      entity.resolved = true;
      if (!invulnerable && dx * dx <= nearSum * nearSum) {
        work.nearMisses += 1;
        work.bonusScore += DESVIA_NEAR_MISS_POINTS;
        events.push({
          type: "nearMiss",
          points: DESVIA_NEAR_MISS_POINTS,
          x: entity.x,
          y: work.shipY,
        });
      }
    }
    kept.push(entity);
  }
  work.entities = kept;
}

/**
 * Avança o relógio em substeps fixos: move a nave com aceleração suave e bordas, faz meteoros e
 * estrelas caírem (com deriva lateral opcional), resolve coletas/rasantes/batidas em pixels e
 * encerra na terceira batida ou no fim da rota.
 */
export function tickDesvia(
  state: DesviaState,
  now: number,
  rng: DesviaRng,
  arena?: DesviaArena,
): { state: DesviaState; events: DesviaEvent[] } {
  if (state.status !== "playing") return { state, events: [] };
  const { width, height } = arenaSize(arena);
  const events: DesviaEvent[] = [];
  const frameMs = Math.max(0, now - state.lastTickAt);
  if (frameMs <= 0) return { state, events: [] };

  const routeEndAt = state.startedAt + DESVIA_ROUTE_MS;
  const simulatedMs = Math.min(frameMs, DESVIA_MAX_FRAME_MS);
  const simulationEnd = Math.min(state.lastTickAt + simulatedMs, routeEndAt);

  const work: DesviaWork = {
    shipX: state.shipX,
    shipY: state.shipY ?? DESVIA_SHIP_Y,
    vx: state.vx ?? 0,
    vy: state.vy ?? 0,
    entities: state.entities.map((entity) => ({ ...entity })),
    nextEntityId: state.nextEntityId,
    nextMeteorAt: state.nextMeteorAt,
    nextStarAt: state.nextStarAt,
    meteorCount: state.meteorCount,
    starSpawnCount: state.starSpawnCount,
    stars: state.stars,
    nearMisses: state.nearMisses,
    mistakes: state.mistakes,
    bonusScore: state.bonusScore,
    invulnerableUntil: state.invulnerableUntil,
    finished: false,
    finishReason: null,
    finishedAt: 0,
  };

  let simTime = state.lastTickAt;
  while (!work.finished && simTime < simulationEnd) {
    const stepMs = Math.min(DESVIA_SUBSTEP_MS, simulationEnd - simTime);
    const dt = stepMs / 1_000;
    simTime += stepMs;
    stepShip(work, state.steer, state.steerY ?? 0, dt, width, height);
    stepEntities(work, dt);
    spawnDue(work, simTime, state.startedAt, rng);
    resolveCollisions(work, simTime, width, height, events);
  }

  if (!work.finished && now - state.startedAt >= DESVIA_ROUTE_MS) {
    work.finished = true;
    work.finishReason = "route";
    work.finishedAt = routeEndAt;
  }
  if (work.finished) events.push({ type: "finish" });

  const scoredElapsed = Math.min(Math.max(0, now - state.startedAt), DESVIA_ROUTE_MS);
  const base = Math.floor((scoredElapsed * DESVIA_DISTANCE_POINTS_PER_SEC) / 1_000);
  const score = Math.min(DESVIA_MAX_SCORE, base + work.bonusScore);

  return {
    state: {
      ...state,
      status: work.finished ? "finished" : "playing",
      shipX: work.shipX,
      shipY: work.shipY,
      steer: work.finished ? 0 : state.steer,
      steerY: work.finished ? 0 : (state.steerY ?? 0),
      vx: work.finished ? 0 : work.vx,
      vy: work.finished ? 0 : work.vy,
      entities: work.entities,
      nextEntityId: work.nextEntityId,
      nextMeteorAt: work.nextMeteorAt,
      nextStarAt: work.nextStarAt,
      meteorCount: work.meteorCount,
      starSpawnCount: work.starSpawnCount,
      stars: work.stars,
      nearMisses: work.nearMisses,
      mistakes: work.mistakes,
      bonusScore: work.bonusScore,
      score,
      finishedAt: work.finished ? work.finishedAt : 0,
      finishReason: work.finished ? work.finishReason : state.finishReason,
      invulnerableUntil: work.invulnerableUntil,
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
      steerY: 0,
      vx: 0,
      vy: 0,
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
