import type { TracoEvent } from "../../types/domain/games/traco-event.js";
import type { TracoFinishReason } from "../../types/domain/games/traco-finish-reason.js";
import type { TracoObstacle } from "../../types/domain/games/traco-obstacle.js";
import type { TracoPoint } from "../../types/domain/games/traco-point.js";
import type { TracoRng } from "../../types/domain/games/traco-rng.js";
import type { TracoRunResult } from "../../types/domain/games/traco-run-result.js";
import type { TracoState } from "../../types/domain/games/traco-state.js";

/**
 * Traço: desenhe uma rampa (dedo/mouse) e solte a bola para rolar até a cesta. Cada sala concluída
 * vale 200 pontos; se a bola parar fora da cesta é uma bola perdida (até 3, cada uma custa uma vida
 * e 1 faísca) e a bola volta ao início da sala. A partida dura 60 s ou até apertar Encerrar.
 */
export const TRACO_MAX_SCORE = 10_000;
export const TRACO_MAX_MISTAKES = 3;
export const TRACO_DURATION_MS = 60_000;
export const TRACO_ROOM_POINTS = 200;
export const TRACO_BALL_RADIUS = 0.026;
export const TRACO_GRAVITY = 2.0;
export const TRACO_MAX_SPEED = 3.5;
export const TRACO_STROKE_HALF_WIDTH = 0.014;
export const TRACO_STROKE_MIN_STEP = 0.012;
export const TRACO_STROKE_MAX_POINTS = 220;
export const TRACO_CUP_RADIUS = 0.06;
export const TRACO_REST_SPEED = 0.12;
export const TRACO_REST_MS = 900;
export const TRACO_WALL_RESTITUTION = 0.15;

const MAX_FRAME_MS = 250;
const SUBSTEP_MS = 8;
const POINT_MARGIN = 0.02;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Deterministic mulberry32 RNG for tests; the game itself uses Math.random. */
export function createTracoRng(seed: number): TracoRng {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

function roll(rng: TracoRng): number {
  return clamp(rng(), 0, 0.999999);
}

const CUP_CANDIDATES: ReadonlyArray<{ x: number; y: number }> = [
  { x: 0.78, y: 0.72 },
  { x: 0.3, y: 0.78 },
  { x: 0.8, y: 0.45 },
  { x: 0.55, y: 0.78 },
  { x: 0.74, y: 0.6 },
];

function pointNearRect(
  pointX: number,
  pointY: number,
  rect: TracoObstacle,
  margin: number,
): boolean {
  const nearestX = clamp(pointX, rect.x, rect.x + rect.w);
  const nearestY = clamp(pointY, rect.y, rect.y + rect.h);
  return Math.hypot(pointX - nearestX, pointY - nearestY) < margin;
}

/** Room 1 is always simple (no obstacles, cup at 0.78/0.72); later rooms add blocks. */
export function generateTracoRoom(
  rng: TracoRng,
  room: number,
): { startX: number; startY: number; cupX: number; cupY: number; obstacles: TracoObstacle[] } {
  const startX = 0.18 + roll(rng) * 0.06;
  const startY = 0.16 + roll(rng) * 0.05;
  let cupX = 0.78;
  let cupY = 0.72;
  if (room > 1) {
    const candidate = CUP_CANDIDATES[Math.floor(roll(rng) * CUP_CANDIDATES.length)]!;
    if (Math.hypot(candidate.x - startX, candidate.y - startY) > 0.45) {
      cupX = candidate.x;
      cupY = candidate.y;
    }
  }
  const obstacles: TracoObstacle[] = [];
  if (room >= 2) {
    const block: TracoObstacle = {
      x: 0.26 + roll(rng) * 0.2,
      y: 0.42 + roll(rng) * 0.15,
      w: 0.22,
      h: 0.05,
    };
    if (
      !pointNearRect(startX, startY, block, 0.12 + TRACO_CUP_RADIUS) &&
      !pointNearRect(cupX, cupY, block, 0.14 + TRACO_CUP_RADIUS)
    ) {
      obstacles.push(block);
    }
  }
  if (room >= 3) {
    const block: TracoObstacle = {
      x: 0.5 + roll(rng) * 0.12,
      y: 0.6 + roll(rng) * 0.08,
      w: 0.2,
      h: 0.05,
    };
    const clearOfAll =
      !pointNearRect(startX, startY, block, 0.12 + TRACO_CUP_RADIUS) &&
      !pointNearRect(cupX, cupY, block, 0.14 + TRACO_CUP_RADIUS) &&
      obstacles.every(
        (other) => !pointNearRect(block.x + block.w / 2, block.y + block.h / 2, other, 0.12),
      );
    if (clearOfAll) obstacles.push(block);
  }
  return { startX, startY, cupX, cupY, obstacles };
}

export function idleTraco(): TracoState {
  return {
    status: "idle",
    ballX: 0.2,
    ballY: 0.18,
    vx: 0,
    vy: 0,
    flying: false,
    stroke: [],
    startX: 0.2,
    startY: 0.18,
    cupX: 0.78,
    cupY: 0.72,
    obstacles: [],
    rooms: 0,
    mistakes: 0,
    score: 0,
    restMs: 0,
    startedAt: 0,
    finishedAt: 0,
    finishReason: null,
    lastTickAt: 0,
  };
}

export function startTraco(now: number, rng: TracoRng): TracoState {
  const room = generateTracoRoom(rng, 1);
  return {
    ...idleTraco(),
    status: "playing",
    ballX: room.startX,
    ballY: room.startY,
    ...room,
    startedAt: now,
    lastTickAt: now,
  };
}

function clampPoint(x: number, y: number): TracoPoint {
  return {
    x: clamp(x, POINT_MARGIN, 1 - POINT_MARGIN),
    y: clamp(y, POINT_MARGIN, 1 - POINT_MARGIN),
  };
}

/** Começa um traço novo (apaga o anterior). Só vale com a partida em andamento e bola parada. */
export function beginTracoStroke(state: TracoState, x: number, y: number): TracoState {
  if (state.status !== "playing" || state.flying) return state;
  return { ...state, stroke: [clampPoint(x, y)], restMs: 0 };
}

/** Estende o traço atual; ignora pontos colados e limita o total para manter o jogo leve. */
export function extendTracoStroke(state: TracoState, x: number, y: number): TracoState {
  if (state.status !== "playing" || state.flying || state.stroke.length === 0) return state;
  if (state.stroke.length >= TRACO_STROKE_MAX_POINTS) return state;
  const point = clampPoint(x, y);
  const last = state.stroke[state.stroke.length - 1]!;
  if (Math.hypot(point.x - last.x, point.y - last.y) < TRACO_STROKE_MIN_STEP) return state;
  return { ...state, stroke: [...state.stroke, point] };
}

export function clearTracoStroke(state: TracoState): TracoState {
  if (state.status !== "playing" || state.flying || state.stroke.length === 0) return state;
  return { ...state, stroke: [] };
}

/** Solta a bola com o traço atual; exige pelo menos dois pontos desenhados. */
export function launchTraco(
  state: TracoState,
  _now: number,
): { state: TracoState; events: TracoEvent[] } {
  if (state.status !== "playing" || state.flying || state.stroke.length < 2) {
    return { state, events: [] };
  }
  return {
    state: {
      ...state,
      flying: true,
      ballX: state.startX,
      ballY: state.startY,
      vx: 0,
      vy: 0,
      restMs: 0,
    },
    events: [{ type: "launch" }],
  };
}

function collideObstacles(
  ballX: number,
  ballY: number,
  vx: number,
  vy: number,
  obstacles: TracoObstacle[],
): { x: number; y: number; vx: number; vy: number } {
  let x = ballX;
  let y = ballY;
  let nextVx = vx;
  let nextVy = vy;
  const radius = TRACO_BALL_RADIUS;
  for (const rect of obstacles) {
    const nearestX = clamp(x, rect.x, rect.x + rect.w);
    const nearestY = clamp(y, rect.y, rect.y + rect.h);
    const dx = x - nearestX;
    const dy = y - nearestY;
    const dist2 = dx * dx + dy * dy;
    if (dist2 >= radius * radius) continue;
    if (dist2 < 1e-9) {
      const toTop = y - rect.y;
      const toBottom = rect.y + rect.h - y;
      const toLeft = x - rect.x;
      const toRight = rect.x + rect.w - x;
      const min = Math.min(toTop, toBottom, toLeft, toRight);
      if (min === toTop) {
        y = rect.y - radius;
        nextVy = Math.min(nextVy, -nextVy * 0.1);
      } else if (min === toBottom) {
        y = rect.y + rect.h + radius;
        nextVy = Math.max(nextVy, 0);
      } else if (min === toLeft) {
        x = rect.x - radius;
        nextVx = Math.min(nextVx, 0);
      } else {
        x = rect.x + rect.w + radius;
        nextVx = Math.max(nextVx, 0);
      }
      continue;
    }
    const dist = Math.sqrt(dist2);
    const nx = dx / dist;
    const ny = dy / dist;
    const push = radius - dist + 1e-4;
    x += nx * push;
    y += ny * push;
    const normalSpeed = nextVx * nx + nextVy * ny;
    if (normalSpeed < 0) {
      nextVx -= normalSpeed * nx;
      nextVy -= normalSpeed * ny;
    }
  }
  return { x, y, vx: nextVx, vy: nextVy };
}

function collideStroke(
  ballX: number,
  ballY: number,
  vx: number,
  vy: number,
  stroke: TracoPoint[],
): { x: number; y: number; vx: number; vy: number } {
  if (stroke.length < 2) return { x: ballX, y: ballY, vx, vy };
  let x = ballX;
  let y = ballY;
  let nextVx = vx;
  let nextVy = vy;
  const minDist = TRACO_BALL_RADIUS + TRACO_STROKE_HALF_WIDTH;
  for (let index = 0; index < stroke.length - 1; index++) {
    const a = stroke[index]!;
    const b = stroke[index + 1]!;
    const abx = b.x - a.x;
    const aby = b.y - a.y;
    const lengthSq = abx * abx + aby * aby;
    if (lengthSq < 1e-9) continue;
    const t = clamp(((x - a.x) * abx + (y - a.y) * aby) / lengthSq, 0, 1);
    const closestX = a.x + abx * t;
    const closestY = a.y + aby * t;
    const dx = x - closestX;
    const dy = y - closestY;
    const dist2 = dx * dx + dy * dy;
    if (dist2 >= minDist * minDist || dist2 < 1e-12) continue;
    const dist = Math.sqrt(dist2);
    const nx = dx / dist;
    const ny = dy / dist;
    const push = minDist - dist + 1e-4;
    x += nx * push;
    y += ny * push;
    const normalSpeed = nextVx * nx + nextVy * ny;
    if (normalSpeed < 0) {
      nextVx -= normalSpeed * nx;
      nextVy -= normalSpeed * ny;
    }
    // Atrito leve: a bola rola pela rampa sem ganhar energia.
    nextVx *= 0.999;
    nextVy *= 0.999;
  }
  return { x, y, vx: nextVx, vy: nextVy };
}

/** Avança a física da bola (gravidade, obstáculos, rampa, paredes, cesta e repouso). */
export function tickTraco(
  state: TracoState,
  now: number,
  rng: TracoRng,
): { state: TracoState; events: TracoEvent[] } {
  if (state.status !== "playing") return { state, events: [] };
  const events: TracoEvent[] = [];
  const elapsed = Math.max(0, now - state.startedAt);
  const dtMs = clamp(now - state.lastTickAt, 0, MAX_FRAME_MS);
  let ballX = state.ballX;
  let ballY = state.ballY;
  let vx = state.vx;
  let vy = state.vy;
  let flying = state.flying;
  let stroke = state.stroke;
  let startX = state.startX;
  let startY = state.startY;
  let cupX = state.cupX;
  let cupY = state.cupY;
  let obstacles = state.obstacles;
  let rooms = state.rooms;
  let mistakes = state.mistakes;
  let score = state.score;
  let restMs = state.restMs;
  let finished = false;
  let finishReason: TracoFinishReason | null = null;
  let finishedAt = 0;

  if (dtMs > 0 && flying) {
    const steps = Math.max(1, Math.ceil(dtMs / SUBSTEP_MS));
    const dt = dtMs / 1_000 / steps;
    const airDrag = Math.exp(-0.1 * dt);
    flight: for (let step = 0; step < steps; step++) {
      vy += TRACO_GRAVITY * dt;
      vx *= airDrag;
      vy *= airDrag;
      const speed = Math.hypot(vx, vy);
      if (speed > TRACO_MAX_SPEED) {
        vx = (vx / speed) * TRACO_MAX_SPEED;
        vy = (vy / speed) * TRACO_MAX_SPEED;
      }
      ballX += vx * dt;
      ballY += vy * dt;
      const afterObstacles = collideObstacles(ballX, ballY, vx, vy, obstacles);
      ballX = afterObstacles.x;
      ballY = afterObstacles.y;
      vx = afterObstacles.vx;
      vy = afterObstacles.vy;
      const afterStroke = collideStroke(ballX, ballY, vx, vy, stroke);
      ballX = afterStroke.x;
      ballY = afterStroke.y;
      vx = afterStroke.vx;
      vy = afterStroke.vy;

      const radius = TRACO_BALL_RADIUS;
      if (ballX < radius) {
        ballX = radius;
        if (vx < 0) vx = -vx * TRACO_WALL_RESTITUTION;
      } else if (ballX > 1 - radius) {
        ballX = 1 - radius;
        if (vx > 0) vx = -vx * TRACO_WALL_RESTITUTION;
      }
      if (ballY < radius) {
        ballY = radius;
        if (vy < 0) vy = -vy * TRACO_WALL_RESTITUTION;
      } else if (ballY > 1 - radius) {
        ballY = 1 - radius;
        if (vy > 0) vy = -vy * TRACO_WALL_RESTITUTION;
      }

      if (Math.hypot(ballX - cupX, ballY - cupY) <= TRACO_CUP_RADIUS) {
        rooms += 1;
        score = Math.min(TRACO_MAX_SCORE, score + TRACO_ROOM_POINTS);
        events.push({ type: "room", points: TRACO_ROOM_POINTS, room: rooms, x: cupX, y: cupY });
        const next = generateTracoRoom(rng, rooms + 1);
        startX = next.startX;
        startY = next.startY;
        cupX = next.cupX;
        cupY = next.cupY;
        obstacles = next.obstacles;
        ballX = startX;
        ballY = startY;
        vx = 0;
        vy = 0;
        flying = false;
        stroke = [];
        restMs = 0;
        break flight;
      }

      if (Math.hypot(vx, vy) < TRACO_REST_SPEED) {
        restMs += dt * 1_000;
        if (restMs >= TRACO_REST_MS) {
          mistakes += 1;
          events.push({ type: "miss", mistakes });
          ballX = startX;
          ballY = startY;
          vx = 0;
          vy = 0;
          flying = false;
          stroke = [];
          restMs = 0;
          if (mistakes >= TRACO_MAX_MISTAKES) {
            finished = true;
            finishReason = "mistakes";
            finishedAt = now;
            events.push({ type: "finish" });
          }
          break flight;
        }
      } else {
        restMs = 0;
      }
    }
  }

  if (!finished && elapsed >= TRACO_DURATION_MS) {
    finished = true;
    finishReason = "time";
    finishedAt = state.startedAt + TRACO_DURATION_MS;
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
      stroke,
      startX,
      startY,
      cupX,
      cupY,
      obstacles,
      rooms,
      mistakes,
      score,
      restMs,
      finishedAt: finished ? finishedAt : 0,
      finishReason: finished ? finishReason : state.finishReason,
      lastTickAt: now,
    },
    events,
  };
}

/** Encerra a partida manualmente, mantendo pontos e duração reais. */
export function finishTraco(
  state: TracoState,
  now: number,
): { state: TracoState; events: TracoEvent[] } {
  if (state.status !== "playing") return { state, events: [] };
  return {
    state: {
      ...state,
      status: "finished",
      finishedAt: Math.min(now, state.startedAt + TRACO_DURATION_MS),
      finishReason: "manual",
      flying: false,
      vx: 0,
      vy: 0,
      lastTickAt: now,
    },
    events: [{ type: "finish" }],
  };
}

export function resultOfTraco(state: TracoState): TracoRunResult {
  return {
    score: state.score,
    rooms: state.rooms,
    mistakes: state.mistakes,
    durationMs: state.finishedAt > state.startedAt ? state.finishedAt - state.startedAt : 0,
  };
}
