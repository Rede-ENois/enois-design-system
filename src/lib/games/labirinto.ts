import type { LabirintoCoord } from "../../types/domain/games/labirinto-coord.js";
import type { LabirintoEvent } from "../../types/domain/games/labirinto-event.js";
import type { LabirintoFinishReason } from "../../types/domain/games/labirinto-finish-reason.js";
import type { LabirintoGrid } from "../../types/domain/games/labirinto-grid.js";
import type { LabirintoRng } from "../../types/domain/games/labirinto-rng.js";
import type { LabirintoRunResult } from "../../types/domain/games/labirinto-run-result.js";
import type { LabirintoStar } from "../../types/domain/games/labirinto-star.js";
import type { LabirintoState } from "../../types/domain/games/labirinto-state.js";

/**
 * Labirinto: incline o tabuleiro (dedo, mouse ou teclado) para rolar a bolinha pelos corredores,
 * pegar estrelas e alcançar a saída antes do tempo. Cada buraco custa uma vida (até 3) e a bolinha
 * renasce no início; cada sala concluída abre uma nova com mais buracos. O motor é puro e
 * determinístico com RNG injetável.
 */
export const LABIRINTO_COLS = 9;
export const LABIRINTO_ROWS = 13;
export const LABIRINTO_MAX_SCORE = 10_000;
export const LABIRINTO_MAX_MISTAKES = 3;
export const LABIRINTO_DURATION_MS = 60_000;
export const LABIRINTO_STAR_POINTS = 100;
export const LABIRINTO_ROOM_POINTS = 300;
export const LABIRINTO_STARS_PER_ROOM = 3;
export const LABIRINTO_BALL_RADIUS = 0.3;
export const LABIRINTO_GRAVITY = 7.5;
export const LABIRINTO_DRAG = 1.9;
export const LABIRINTO_MAX_SPEED = 5;
export const LABIRINTO_RESPAWN_MS = 700;
export const LABIRINTO_HOLE_RADIUS = 0.34;
export const LABIRINTO_STAR_RADIUS = 0.36;
export const LABIRINTO_EXIT_RADIUS = 0.34;
export const LABIRINTO_START_COL = 1;
export const LABIRINTO_START_ROW = 1;
export const LABIRINTO_EXIT_COL = LABIRINTO_COLS - 2;
export const LABIRINTO_EXIT_ROW = LABIRINTO_ROWS - 2;

const MAX_FRAME_MS = 100;
const SUBSTEP_MS = 8;

/** Deterministic mulberry32 RNG for tests; the game itself uses Math.random. */
export function createLabirintoRng(seed: number): LabirintoRng {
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

function roll(rng: LabirintoRng): number {
  return clamp(rng(), 0, 0.999999);
}

function shuffle<T>(items: T[], rng: LabirintoRng): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(roll(rng) * (i + 1));
    const tmp = items[i]!;
    items[i] = items[j]!;
    items[j] = tmp;
  }
  return items;
}

function logicalCells(): LabirintoCoord[] {
  const cells: LabirintoCoord[] = [];
  for (let row = 1; row < LABIRINTO_ROWS - 1; row += 2) {
    for (let col = 1; col < LABIRINTO_COLS - 1; col += 2) {
      cells.push({ col, row });
    }
  }
  return cells;
}

function logicalNeighbors(col: number, row: number): LabirintoCoord[] {
  const result: LabirintoCoord[] = [];
  const deltas = [
    [0, -2],
    [2, 0],
    [0, 2],
    [-2, 0],
  ] as const;
  for (const [dc, dr] of deltas) {
    const nc = col + dc;
    const nr = row + dr;
    if (nc >= 1 && nc <= LABIRINTO_COLS - 2 && nr >= 1 && nr <= LABIRINTO_ROWS - 2) {
      result.push({ col: nc, row: nr });
    }
  }
  return result;
}

/** Recursive-backtracker nas células lógicas (ímpares), com alguns atalhos extras para criar ciclos. */
function buildMaze(rng: LabirintoRng): string[][] {
  const cells: string[][] = Array.from({ length: LABIRINTO_ROWS }, () =>
    Array.from({ length: LABIRINTO_COLS }, () => "#"),
  );
  const visited = new Set<string>();
  const stack: LabirintoCoord[] = [{ col: LABIRINTO_START_COL, row: LABIRINTO_START_ROW }];
  visited.add(`${LABIRINTO_START_COL},${LABIRINTO_START_ROW}`);
  cells[LABIRINTO_START_ROW]![LABIRINTO_START_COL] = ".";
  while (stack.length > 0) {
    const current = stack[stack.length - 1]!;
    const candidates = logicalNeighbors(current.col, current.row).filter(
      (cell) => !visited.has(`${cell.col},${cell.row}`),
    );
    if (candidates.length === 0) {
      stack.pop();
      continue;
    }
    const next = candidates[Math.floor(roll(rng) * candidates.length)]!;
    cells[(current.row + next.row) / 2]![(current.col + next.col) / 2] = ".";
    cells[next.row]![next.col] = ".";
    visited.add(`${next.col},${next.row}`);
    stack.push(next);
  }
  for (let row = 1; row < LABIRINTO_ROWS - 1; row++) {
    for (let col = 1; col < LABIRINTO_COLS - 1; col++) {
      if (cells[row]![col] !== "#") continue;
      const verticalWall = col % 2 === 0 && row % 2 === 1;
      const horizontalWall = col % 2 === 1 && row % 2 === 0;
      if ((verticalWall || horizontalWall) && roll(rng) < 0.16) {
        cells[row]![col] = ".";
      }
    }
  }
  cells[LABIRINTO_START_ROW]![LABIRINTO_START_COL] = ".";
  return cells;
}

/** Caminho mais curto (BFS) entre início e saída antes de cavar os buracos; protege a rota segura. */
function shortestPath(cells: string[][]): Set<string> {
  const key = (col: number, row: number) => `${col},${row}`;
  const previous = new Map<string, string | null>();
  const queue: LabirintoCoord[] = [{ col: LABIRINTO_START_COL, row: LABIRINTO_START_ROW }];
  previous.set(key(LABIRINTO_START_COL, LABIRINTO_START_ROW), null);
  let head = 0;
  while (head < queue.length) {
    const current = queue[head++]!;
    if (current.col === LABIRINTO_EXIT_COL && current.row === LABIRINTO_EXIT_ROW) break;
    const moves = [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0],
    ] as const;
    for (const [dx, dy] of moves) {
      const nc = current.col + dx;
      const nr = current.row + dy;
      if (nc < 0 || nr < 0 || nc >= LABIRINTO_COLS || nr >= LABIRINTO_ROWS) continue;
      const step = cells[nr]![nc];
      if (step === "#" || step === "O") continue;
      const nextKey = key(nc, nr);
      if (previous.has(nextKey)) continue;
      previous.set(nextKey, key(current.col, current.row));
      queue.push({ col: nc, row: nr });
    }
  }
  const path = new Set<string>();
  let cursor: string | null = key(LABIRINTO_EXIT_COL, LABIRINTO_EXIT_ROW);
  while (cursor) {
    path.add(cursor);
    cursor = previous.get(cursor) ?? null;
  }
  return path;
}

function nextStarId(stars: LabirintoStar[]): number {
  let max = 0;
  for (const star of stars) max = Math.max(max, star.id);
  return max + 1;
}

/** Gera uma sala nova: labirinto conexo, saída no canto oposto, buracos fora da rota e 3 estrelas. */
export function generateLabirintoRoom(
  rng: LabirintoRng,
  room: number,
  firstStarId = 1,
): { grid: LabirintoGrid; stars: LabirintoStar[] } {
  const cells = buildMaze(rng);
  cells[LABIRINTO_EXIT_ROW]![LABIRINTO_EXIT_COL] = "E";
  const path = shortestPath(cells);
  const isStart = (cell: LabirintoCoord) =>
    cell.col === LABIRINTO_START_COL && cell.row === LABIRINTO_START_ROW;
  const isExit = (cell: LabirintoCoord) =>
    cell.col === LABIRINTO_EXIT_COL && cell.row === LABIRINTO_EXIT_ROW;
  const logical = logicalCells();
  const holeCandidates = shuffle(
    logical.filter(
      (cell) => !isStart(cell) && !isExit(cell) && !path.has(`${cell.col},${cell.row}`),
    ),
    rng,
  );
  const holeCount = Math.min(holeCandidates.length, 2 + clamp(Math.floor(room), 1, 3));
  const holes = holeCandidates.slice(0, holeCount);
  const holeKeys = new Set(holes.map((cell) => `${cell.col},${cell.row}`));
  for (const hole of holes) {
    cells[hole.row]![hole.col] = "O";
  }
  const starCandidates = shuffle(
    logical.filter(
      (cell) => !isStart(cell) && !isExit(cell) && !holeKeys.has(`${cell.col},${cell.row}`),
    ),
    rng,
  );
  const stars: LabirintoStar[] = starCandidates
    .slice(0, Math.min(LABIRINTO_STARS_PER_ROOM, starCandidates.length))
    .map((cell, index) => ({
      id: firstStarId + index,
      col: cell.col,
      row: cell.row,
      collected: false,
    }));
  return { grid: cells.map((row) => row.join("")), stars };
}

export function idleLabirinto(): LabirintoState {
  return {
    status: "idle",
    grid: [],
    ballX: LABIRINTO_START_COL + 0.5,
    ballY: LABIRINTO_START_ROW + 0.5,
    vx: 0,
    vy: 0,
    tiltX: 0,
    tiltY: 0,
    stars: [],
    rooms: 0,
    starsCollected: 0,
    mistakes: 0,
    score: 0,
    startedAt: 0,
    finishedAt: 0,
    finishReason: null,
    lastTickAt: 0,
    respawnUntil: 0,
  };
}

export function startLabirinto(now: number, rng: LabirintoRng): LabirintoState {
  const room = generateLabirintoRoom(rng, 1, 1);
  return {
    ...idleLabirinto(),
    status: "playing",
    grid: room.grid,
    stars: room.stars,
    startedAt: now,
    lastTickAt: now,
  };
}

/** A inclinação vai de -1 a 1 em cada eixo; vetor maior que 1 é normalizado. */
export function tiltLabirinto(state: LabirintoState, x: number, y: number): LabirintoState {
  if (state.status !== "playing") return state;
  const length = Math.hypot(x, y);
  const scale = length > 1 ? 1 / length : 1;
  const tiltX = clamp(x * scale, -1, 1);
  const tiltY = clamp(y * scale, -1, 1);
  if (tiltX === state.tiltX && tiltY === state.tiltY) return state;
  return { ...state, tiltX, tiltY };
}

function collideWalls(
  startX: number,
  startY: number,
  startVx: number,
  startVy: number,
  grid: LabirintoGrid,
): { x: number; y: number; vx: number; vy: number } {
  let x = startX;
  let y = startY;
  let vx = startVx;
  let vy = startVy;
  const radius = LABIRINTO_BALL_RADIUS;
  for (let pass = 0; pass < 2; pass++) {
    const minCol = Math.max(0, Math.floor(x - radius));
    const maxCol = Math.min(LABIRINTO_COLS - 1, Math.floor(x + radius));
    const minRow = Math.max(0, Math.floor(y - radius));
    const maxRow = Math.min(LABIRINTO_ROWS - 1, Math.floor(y + radius));
    for (let row = minRow; row <= maxRow; row++) {
      const line = grid[row];
      if (!line) continue;
      for (let col = minCol; col <= maxCol; col++) {
        if (line[col] !== "#") continue;
        const left = col;
        const right = col + 1;
        const top = row;
        const bottom = row + 1;
        const nearestX = clamp(x, left, right);
        const nearestY = clamp(y, top, bottom);
        const dx = x - nearestX;
        const dy = y - nearestY;
        const dist2 = dx * dx + dy * dy;
        if (dist2 >= radius * radius) continue;
        if (dist2 < 1e-9) {
          const toLeft = x - left;
          const toRight = right - x;
          const toTop = y - top;
          const toBottom = bottom - y;
          const min = Math.min(toLeft, toRight, toTop, toBottom);
          if (min === toLeft) {
            x = left - radius;
            vx = Math.min(vx, 0);
          } else if (min === toRight) {
            x = right + radius;
            vx = Math.max(vx, 0);
          } else if (min === toTop) {
            y = top - radius;
            vy = Math.min(vy, 0);
          } else {
            y = bottom + radius;
            vy = Math.max(vy, 0);
          }
          continue;
        }
        const dist = Math.sqrt(dist2);
        const nx = dx / dist;
        const ny = dy / dist;
        const push = radius - dist + 1e-4;
        x += nx * push;
        y += ny * push;
        const normalSpeed = vx * nx + vy * ny;
        if (normalSpeed < 0) {
          vx -= normalSpeed * nx;
          vy -= normalSpeed * ny;
        }
      }
    }
  }
  return { x, y, vx, vy };
}

function nearbyHole(x: number, y: number, grid: LabirintoGrid): LabirintoCoord | null {
  const baseCol = Math.floor(x);
  const baseRow = Math.floor(y);
  for (let row = baseRow - 1; row <= baseRow + 1; row++) {
    const line = grid[row];
    if (!line) continue;
    for (let col = baseCol - 1; col <= baseCol + 1; col++) {
      if (line[col] !== "O") continue;
      if (Math.hypot(x - (col + 0.5), y - (row + 0.5)) <= LABIRINTO_HOLE_RADIUS) {
        return { col, row };
      }
    }
  }
  return null;
}

export function tickLabirinto(
  state: LabirintoState,
  now: number,
  rng: LabirintoRng,
): { state: LabirintoState; events: LabirintoEvent[] } {
  if (state.status !== "playing") return { state, events: [] };
  const events: LabirintoEvent[] = [];
  const dtMs = clamp(now - state.lastTickAt, 0, MAX_FRAME_MS);
  let grid = state.grid;
  let stars = state.stars;
  let ballX = state.ballX;
  let ballY = state.ballY;
  let vx = state.vx;
  let vy = state.vy;
  let rooms = state.rooms;
  let starsCollected = state.starsCollected;
  let mistakes = state.mistakes;
  let score = state.score;
  let respawnUntil = state.respawnUntil;
  let finished = false;
  let finishReason: LabirintoFinishReason | null = null;
  let finishedAt = 0;
  const elapsed = Math.max(0, now - state.startedAt);

  if (dtMs > 0 && now >= respawnUntil) {
    const steps = Math.max(1, Math.ceil(dtMs / SUBSTEP_MS));
    const dt = dtMs / 1_000 / steps;
    const drag = Math.exp(-LABIRINTO_DRAG * dt);
    roomLoop: for (let step = 0; step < steps; step++) {
      vx = (vx + state.tiltX * LABIRINTO_GRAVITY * dt) * drag;
      vy = (vy + state.tiltY * LABIRINTO_GRAVITY * dt) * drag;
      const speed = Math.hypot(vx, vy);
      if (speed > LABIRINTO_MAX_SPEED) {
        vx = (vx / speed) * LABIRINTO_MAX_SPEED;
        vy = (vy / speed) * LABIRINTO_MAX_SPEED;
      }
      ballX += vx * dt;
      ballY += vy * dt;
      const collided = collideWalls(ballX, ballY, vx, vy, grid);
      ballX = collided.x;
      ballY = collided.y;
      vx = collided.vx;
      vy = collided.vy;

      const hole = nearbyHole(ballX, ballY, grid);
      if (hole) {
        mistakes += 1;
        events.push({ type: "fall", mistakes, col: hole.col, row: hole.row });
        ballX = LABIRINTO_START_COL + 0.5;
        ballY = LABIRINTO_START_ROW + 0.5;
        vx = 0;
        vy = 0;
        if (mistakes >= LABIRINTO_MAX_MISTAKES) {
          finished = true;
          finishReason = "mistakes";
          finishedAt = now;
        } else {
          respawnUntil = now + LABIRINTO_RESPAWN_MS;
        }
        break roomLoop;
      }

      for (const star of stars) {
        if (star.collected) continue;
        if (
          Math.hypot(ballX - (star.col + 0.5), ballY - (star.row + 0.5)) <= LABIRINTO_STAR_RADIUS
        ) {
          stars = stars.map((other) =>
            other.id === star.id ? { ...other, collected: true } : other,
          );
          starsCollected += 1;
          score = Math.min(LABIRINTO_MAX_SCORE, score + LABIRINTO_STAR_POINTS);
          events.push({
            type: "star",
            points: LABIRINTO_STAR_POINTS,
            col: star.col,
            row: star.row,
          });
        }
      }

      if (
        grid[LABIRINTO_EXIT_ROW]?.[LABIRINTO_EXIT_COL] === "E" &&
        Math.hypot(ballX - (LABIRINTO_EXIT_COL + 0.5), ballY - (LABIRINTO_EXIT_ROW + 0.5)) <=
          LABIRINTO_EXIT_RADIUS
      ) {
        rooms += 1;
        score = Math.min(LABIRINTO_MAX_SCORE, score + LABIRINTO_ROOM_POINTS);
        events.push({ type: "room", points: LABIRINTO_ROOM_POINTS, room: rooms });
        const next = generateLabirintoRoom(rng, rooms + 1, nextStarId(stars));
        grid = next.grid;
        stars = next.stars;
        ballX = LABIRINTO_START_COL + 0.5;
        ballY = LABIRINTO_START_ROW + 0.5;
        vx = 0;
        vy = 0;
        break roomLoop;
      }
    }
  }

  if (!finished && elapsed >= LABIRINTO_DURATION_MS) {
    finished = true;
    finishReason = "time";
    finishedAt = state.startedAt + LABIRINTO_DURATION_MS;
  }
  if (finished) events.push({ type: "finish" });

  return {
    state: {
      ...state,
      status: finished ? "finished" : "playing",
      grid,
      ballX,
      ballY,
      vx,
      vy,
      stars,
      rooms,
      starsCollected,
      mistakes,
      score,
      finishedAt: finished ? finishedAt : 0,
      finishReason: finished ? finishReason : state.finishReason,
      respawnUntil,
      lastTickAt: now,
    },
    events,
  };
}

/** Encerra a partida manualmente, mantendo pontos e duração reais. */
export function finishLabirinto(
  state: LabirintoState,
  now: number,
): { state: LabirintoState; events: LabirintoEvent[] } {
  if (state.status !== "playing") return { state, events: [] };
  const finishedAt = Math.min(now, state.startedAt + LABIRINTO_DURATION_MS);
  return {
    state: {
      ...state,
      status: "finished",
      finishedAt,
      finishReason: "manual",
      tiltX: 0,
      tiltY: 0,
      lastTickAt: now,
    },
    events: [{ type: "finish" }],
  };
}

export function resultOfLabirinto(state: LabirintoState): LabirintoRunResult {
  return {
    score: state.score,
    rooms: state.rooms,
    stars: state.starsCollected,
    mistakes: state.mistakes,
    durationMs: state.finishedAt > state.startedAt ? state.finishedAt - state.startedAt : 0,
  };
}
