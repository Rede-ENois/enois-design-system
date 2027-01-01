import type { CestaEvent } from "../../types/domain/games/cesta-event.js";
import type { CestaFinishReason } from "../../types/domain/games/cesta-finish-reason.js";
import type { CestaRng } from "../../types/domain/games/cesta-rng.js";
import type { CestaRunResult } from "../../types/domain/games/cesta-run-result.js";
import type { CestaState } from "../../types/domain/games/cesta-state.js";

/**
 * Cesta: arraste para trás e solte para arremessar a bola na cesta, que desliza de um lado ao
 * outro. Cesta vale 150 e bola limpa (sem tocar no aro ou na tabela) vale +50; cada bola perdida
 * custa uma vida (até 3) e 1 faísca do saldo. A partida dura 60 s ou termina no botão Encerrar.
 */
export const CESTA_MAX_SCORE = 10_000;
export const CESTA_MAX_MISTAKES = 3;
export const CESTA_DURATION_MS = 60_000;
export const CESTA_BASKET_POINTS = 150;
export const CESTA_SWISH_BONUS = 50;
export const CESTA_GRAVITY = 2.0;
export const CESTA_SHOT_SPEED_MIN = 1.0;
export const CESTA_SHOT_SPEED_MAX = 2.8;
export const CESTA_BALL_RADIUS = 0.03;
export const CESTA_BALL_START_X = 0.24;
export const CESTA_BALL_START_Y = 0.78;
export const CESTA_HOOP_BASE_X = 0.82;
export const CESTA_HOOP_AMPLITUDE = 0.03;
export const CESTA_HOOP_Y = 0.42;
export const CESTA_RIM_HALF = 0.095;
export const CESTA_RIM_RADIUS = 0.014;
export const CESTA_BACKBOARD_OFFSET = 0.115;
export const CESTA_BACKBOARD_TOP = CESTA_HOOP_Y - 0.19;
export const CESTA_BACKBOARD_BOTTOM = CESTA_HOOP_Y + 0.03;
export const CESTA_DRAG_FULL = 0.45;
export const CESTA_DEFAULT_AIM_X = 0.3420201433256687;
export const CESTA_DEFAULT_AIM_Y = -0.9396926207859084;
export const CESTA_DEFAULT_POWER = 0.293;

const MAX_FRAME_MS = 100;
const SUBSTEP_MS = 8;
const MAX_TRAJECTORY_POINTS = 48;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Deterministic mulberry32 RNG for tests; the game itself uses Math.random. */
export function createCestaRng(seed: number): CestaRng {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

/** Posição horizontal da cesta ao longo do tempo (oscila suavemente em torno de 0,82). */
export function cestaHoopX(elapsedMs: number): number {
  return CESTA_HOOP_BASE_X + CESTA_HOOP_AMPLITUDE * Math.sin(Math.max(0, elapsedMs) / 1_100);
}

/** Velocidade inicial do arremesso para uma força de 0,1 a 1. */
export function cestaShotSpeed(power: number): number {
  const clamped = clamp(power, 0.1, 1);
  return CESTA_SHOT_SPEED_MIN + (CESTA_SHOT_SPEED_MAX - CESTA_SHOT_SPEED_MIN) * clamped;
}

/** Trajetória prevista (sem colisões) para a mira atual; usada nos pontinhos da view. */
export function cestaTrajectory(
  aimX: number,
  aimY: number,
  power: number,
  startX = CESTA_BALL_START_X,
  startY = CESTA_BALL_START_Y,
): Array<{ x: number; y: number }> {
  const length = Math.hypot(aimX, aimY);
  if (length <= 0) return [];
  const dirX = aimX / length;
  const dirY = aimY / length;
  const speed = cestaShotSpeed(power);
  let x = startX;
  let y = startY;
  const vx = dirX * speed;
  let vy = dirY * speed;
  const step = 0.04;
  const points: Array<{ x: number; y: number }> = [];
  for (let index = 0; index < MAX_TRAJECTORY_POINTS; index++) {
    vy += CESTA_GRAVITY * step;
    x += vx * step;
    y += vy * step;
    points.push({ x, y });
    if (y > 1.05 || x > 1.08 || x < -0.08) break;
  }
  return points;
}

export function idleCesta(): CestaState {
  return {
    status: "idle",
    ballX: CESTA_BALL_START_X,
    ballY: CESTA_BALL_START_Y,
    vx: 0,
    vy: 0,
    flying: false,
    rimTouched: false,
    aimX: CESTA_DEFAULT_AIM_X,
    aimY: CESTA_DEFAULT_AIM_Y,
    aimPower: CESTA_DEFAULT_POWER,
    baskets: 0,
    swishes: 0,
    mistakes: 0,
    score: 0,
    startedAt: 0,
    finishedAt: 0,
    finishReason: null,
    lastTickAt: 0,
  };
}

export function startCesta(now: number, _rng: CestaRng): CestaState {
  return {
    ...idleCesta(),
    status: "playing",
    startedAt: now,
    lastTickAt: now,
  };
}

/** Atualiza direção (normalizada) e força (0,1–1) da mira; trava durante o voo. */
export function setAimCesta(
  state: CestaState,
  aimX: number,
  aimY: number,
  power: number,
): CestaState {
  if (state.status !== "playing" || state.flying) return state;
  const length = Math.hypot(aimX, aimY);
  if (length <= 0) return state;
  const nextX = aimX / length;
  const nextY = aimY / length;
  const nextPower = clamp(power, 0.1, 1);
  if (nextX === state.aimX && nextY === state.aimY && nextPower === state.aimPower) {
    return state;
  }
  return { ...state, aimX: nextX, aimY: nextY, aimPower: nextPower };
}

/** Dispara a bola com a mira atual; a física e a cesta são resolvidas em tickCesta. */
export function shootCesta(
  state: CestaState,
  _now: number,
): { state: CestaState; events: CestaEvent[] } {
  if (state.status !== "playing" || state.flying) return { state, events: [] };
  const length = Math.hypot(state.aimX, state.aimY);
  if (length <= 0) return { state, events: [] };
  const speed = cestaShotSpeed(state.aimPower);
  return {
    state: {
      ...state,
      ballX: CESTA_BALL_START_X,
      ballY: CESTA_BALL_START_Y,
      vx: (state.aimX / length) * speed,
      vy: (state.aimY / length) * speed,
      flying: true,
      rimTouched: false,
    },
    events: [{ type: "shoot" }],
  };
}

function resetBall() {
  return {
    ballX: CESTA_BALL_START_X,
    ballY: CESTA_BALL_START_Y,
    vx: 0,
    vy: 0,
    flying: false,
    rimTouched: false,
  };
}

/** Avança a física da bola, resolve cesta/bola limpa/aro/tabela/erros e o relógio de 60 s. */
export function tickCesta(
  state: CestaState,
  now: number,
): { state: CestaState; events: CestaEvent[] } {
  if (state.status !== "playing") return { state, events: [] };
  const events: CestaEvent[] = [];
  const elapsed = Math.max(0, now - state.startedAt);
  const dtMs = clamp(now - state.lastTickAt, 0, MAX_FRAME_MS);
  let ballX = state.ballX;
  let ballY = state.ballY;
  let vx = state.vx;
  let vy = state.vy;
  let flying = state.flying;
  let rimTouched = state.rimTouched;
  let baskets = state.baskets;
  let swishes = state.swishes;
  let mistakes = state.mistakes;
  let score = state.score;
  let finished = false;
  let finishReason: CestaFinishReason | null = null;
  let finishedAt = 0;
  const hoopX = cestaHoopX(elapsed);
  const rimPassWindow = CESTA_RIM_HALF - CESTA_RIM_RADIUS - CESTA_BALL_RADIUS;
  const backboardX = hoopX + CESTA_BACKBOARD_OFFSET;

  if (dtMs > 0 && flying) {
    const steps = Math.max(1, Math.ceil(dtMs / SUBSTEP_MS));
    const dt = dtMs / 1_000 / steps;
    for (let step = 0; step < steps; step++) {
      const previousY = ballY;
      vy += CESTA_GRAVITY * dt;
      ballX += vx * dt;
      ballY += vy * dt;

      if (
        vx > 0 &&
        ballX + CESTA_BALL_RADIUS > backboardX &&
        ballX < backboardX &&
        ballY >= CESTA_BACKBOARD_TOP &&
        ballY <= CESTA_BACKBOARD_BOTTOM
      ) {
        ballX = backboardX - CESTA_BALL_RADIUS;
        vx = -Math.abs(vx) * 0.55;
        rimTouched = true;
        events.push({ type: "rim" });
      }

      for (const side of [-1, 1] as const) {
        const rimX = hoopX + side * CESTA_RIM_HALF;
        const dx = ballX - rimX;
        const dy = ballY - CESTA_HOOP_Y;
        const distance = Math.hypot(dx, dy);
        const minDistance = CESTA_BALL_RADIUS + CESTA_RIM_RADIUS;
        if (distance < minDistance && distance > 1e-9) {
          const nx = dx / distance;
          const ny = dy / distance;
          ballX = rimX + nx * minDistance;
          ballY = CESTA_HOOP_Y + ny * minDistance;
          const normalSpeed = vx * nx + vy * ny;
          rimTouched = true;
          if (normalSpeed < 0) {
            vx -= 1.5 * normalSpeed * nx;
            vy -= 1.5 * normalSpeed * ny;
            events.push({ type: "rim" });
          }
        }
      }

      if (
        vy > 0 &&
        previousY <= CESTA_HOOP_Y &&
        ballY > CESTA_HOOP_Y &&
        Math.abs(ballX - hoopX) <= rimPassWindow
      ) {
        const swish = !rimTouched;
        const points = CESTA_BASKET_POINTS + (swish ? CESTA_SWISH_BONUS : 0);
        score = Math.min(CESTA_MAX_SCORE, score + points);
        baskets += 1;
        if (swish) swishes += 1;
        events.push({ type: "basket", points, swish, x: hoopX, y: CESTA_HOOP_Y });
        ({ ballX, ballY, vx, vy, flying, rimTouched } = resetBall());
        break;
      }

      if (ballY > 1.04 || ballX > 1.07 || ballX < -0.07) {
        mistakes += 1;
        events.push({ type: "miss", mistakes });
        ({ ballX, ballY, vx, vy, flying, rimTouched } = resetBall());
        if (mistakes >= CESTA_MAX_MISTAKES) {
          finished = true;
          finishReason = "mistakes";
          finishedAt = now;
          events.push({ type: "finish" });
        }
        break;
      }
    }
  }

  if (!finished && elapsed >= CESTA_DURATION_MS) {
    finished = true;
    finishReason = "time";
    finishedAt = state.startedAt + CESTA_DURATION_MS;
    events.push({ type: "finish" });
  }

  return {
    state: {
      ...state,
      status: finished ? "finished" : "playing",
      ballX,
      ballY,
      vx,
      vy,
      flying,
      rimTouched,
      baskets,
      swishes,
      mistakes,
      score,
      finishedAt: finished ? finishedAt : 0,
      finishReason: finished ? finishReason : state.finishReason,
      lastTickAt: now,
    },
    events,
  };
}

/** Encerra a partida manualmente, mantendo pontos e duração reais. */
export function finishCesta(
  state: CestaState,
  now: number,
): { state: CestaState; events: CestaEvent[] } {
  if (state.status !== "playing") return { state, events: [] };
  return {
    state: {
      ...state,
      status: "finished",
      finishedAt: Math.min(now, state.startedAt + CESTA_DURATION_MS),
      finishReason: "manual",
      flying: false,
      vx: 0,
      vy: 0,
      lastTickAt: now,
    },
    events: [{ type: "finish" }],
  };
}

export function resultOfCesta(state: CestaState): CestaRunResult {
  return {
    score: state.score,
    baskets: state.baskets,
    swishes: state.swishes,
    mistakes: state.mistakes,
    durationMs: state.finishedAt > state.startedAt ? state.finishedAt - state.startedAt : 0,
  };
}
