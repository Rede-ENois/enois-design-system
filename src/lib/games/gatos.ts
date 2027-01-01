import type { GatosActive } from "../../types/domain/games/gatos-active.js";
import type { GatosBoard } from "../../types/domain/games/gatos-board.js";
import type { GatosCellOffset } from "../../types/domain/games/gatos-cell-offset.js";
import type { GatosEvent } from "../../types/domain/games/gatos-event.js";
import type { GatosFinishReason } from "../../types/domain/games/gatos-finish-reason.js";
import type { GatosRng } from "../../types/domain/games/gatos-rng.js";
import type { GatosRotation } from "../../types/domain/games/gatos-rotation.js";
import type { GatosRunResult } from "../../types/domain/games/gatos-run-result.js";
import type { GatosState } from "../../types/domain/games/gatos-state.js";

/** Gatos: peças tetrominó caem numa torre 10×15; cada gato tem forma, cor e 10 falas próprias. */
export const GATOS_COLS = 10;
export const GATOS_ROWS = 15;
export const GATOS_CATS = 7;
export const GATOS_PHRASES_PER_CAT = 10;
export const GATOS_MAX_MISTAKES = 3;
export const GATOS_MAX_SCORE = 10_000;
export const GATOS_PIECE_POINTS = 10;
export const GATOS_LINE_POINTS: readonly number[] = [0, 100, 300, 500, 800];
export const GATOS_COMBO_BONUS = 50;
export const GATOS_BASE_INTERVAL_MS = 900;
export const GATOS_MIN_INTERVAL_MS = 180;
export const GATOS_SPEED_STEP_MS = 80;
export const GATOS_LINES_PER_LEVEL = 4;
export const GATOS_MAX_DURATION_MS = 300_000;
export const GATOS_GOAL = 600;
export const GATOS_EMPTY = -1;

const BASE_SHAPES: readonly (readonly number[])[] = [
  // 0 — I (Zeca, o preto do Chevette)
  [0, 0, 0, 0, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0],
  // 1 — O (Tofu, o comilão)
  [1, 1, 1, 1],
  // 2 — T (Tux, o mordomo)
  [0, 1, 0, 1, 1, 1, 0, 0, 0],
  // 3 — L (Nala, a diva)
  [0, 0, 1, 1, 1, 1, 0, 0, 0],
  // 4 — J (Mingau, o filósofo)
  [1, 0, 0, 1, 1, 1, 0, 0, 0],
  // 5 — S (Sakura, a caçadora)
  [0, 1, 1, 1, 1, 0, 0, 0, 0],
  // 6 — Z (Bidu, o fofoqueiro)
  [1, 1, 0, 0, 1, 1, 0, 0, 0],
];

const BASE_SIDES: readonly number[] = [4, 2, 3, 3, 3, 3, 3];

function normalize(matrix: readonly number[], side: number): GatosRotation {
  let minX = side;
  let minY = side;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < side; y += 1) {
    for (let x = 0; x < side; x += 1) {
      if (matrix[y * side + x] === 1) {
        minX = Math.min(minX, x);
        minY = Math.min(minY, y);
        maxX = Math.max(maxX, x);
        maxY = Math.max(maxY, y);
      }
    }
  }
  const cells: GatosCellOffset[] = [];
  for (let y = minY; y <= maxY; y += 1) {
    for (let x = minX; x <= maxX; x += 1) {
      if (matrix[y * side + x] === 1) {
        cells.push({ x: x - minX, y: y - minY });
      }
    }
  }
  return { width: maxX - minX + 1, cells };
}

function rotateMatrix(matrix: readonly number[], side: number): number[] {
  const rotated = new Array<number>(side * side).fill(0);
  for (let y = 0; y < side; y += 1) {
    for (let x = 0; x < side; x += 1) {
      rotated[x * side + (side - 1 - y)] = matrix[y * side + x] ?? 0;
    }
  }
  return rotated;
}

function buildRotations(): readonly (readonly GatosRotation[])[] {
  return BASE_SHAPES.map((base, index) => {
    const side = BASE_SIDES[index]!;
    const rotations: GatosRotation[] = [];
    let matrix = [...base];
    for (let rotation = 0; rotation < 4; rotation += 1) {
      rotations.push(normalize(matrix, side));
      matrix = rotateMatrix(matrix, side);
    }
    return rotations;
  });
}

const ROTATIONS = buildRotations();

/** Células (relativas ao topo esquerdo da peça) de um gato na rotação pedida. */
export function gatosPieceCells(cat: number, rotation: number): readonly GatosCellOffset[] {
  const set = ROTATIONS[cat] ?? ROTATIONS[0]!;
  const normalized = ((rotation % 4) + 4) % 4;
  return set[normalized]!.cells;
}

function pieceWidth(cat: number, rotation: number): number {
  const set = ROTATIONS[cat] ?? ROTATIONS[0]!;
  return set[((rotation % 4) + 4) % 4]!.width;
}

export function createGatosRng(seed: number): GatosRng {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

function roll(rng: GatosRng): number {
  return Math.min(0.999999, Math.max(0, rng()));
}

function emptyBoard(): GatosBoard {
  return Array.from({ length: GATOS_ROWS }, () =>
    Array.from({ length: GATOS_COLS }, () => GATOS_EMPTY),
  );
}

function fits(board: GatosBoard, cat: number, rotation: number, x: number, y: number): boolean {
  for (const cell of gatosPieceCells(cat, rotation)) {
    const boardX = x + cell.x;
    const boardY = y + cell.y;
    if (boardX < 0 || boardX >= GATOS_COLS || boardY < 0 || boardY >= GATOS_ROWS) {
      return false;
    }
    if (board[boardY]?.[boardX] !== GATOS_EMPTY) {
      return false;
    }
  }
  return true;
}

/** Próximo gato da bolsa 7-bag (embaralha com Fisher-Yates usando o RNG injetado). */
function drawFromBag(bag: readonly number[], rng: GatosRng): { cat: number; bag: number[] } {
  let current = bag.length > 0 ? [...bag] : [];
  if (current.length === 0) {
    current = Array.from({ length: GATOS_CATS }, (_, index) => index);
    for (let i = current.length - 1; i > 0; i -= 1) {
      const j = Math.floor(roll(rng) * (i + 1));
      const swap = current[i]!;
      current[i] = current[j]!;
      current[j] = swap;
    }
  }
  const cat = current.shift()!;
  return { cat, bag: current };
}

function pickPhrase(
  cat: number,
  lastPhrases: readonly number[],
  rng: GatosRng,
): { phrase: number; lastPhrases: number[] } {
  let phrase = Math.floor(roll(rng) * GATOS_PHRASES_PER_CAT);
  if (phrase === (lastPhrases[cat] ?? -1)) {
    phrase = (phrase + 1) % GATOS_PHRASES_PER_CAT;
  }
  const updated = [...lastPhrases];
  updated[cat] = phrase;
  return { phrase, lastPhrases: updated };
}

function spawnPiece(
  base: Pick<
    GatosState,
    | "board"
    | "bag"
    | "lastPhrases"
    | "score"
    | "lines"
    | "combo"
    | "bestCombo"
    | "pieces"
    | "mistakes"
    | "startedAt"
    | "lastDropAt"
  >,
  now: number,
  rng: GatosRng,
): { state: GatosState; events: GatosEvent[] } {
  const drawn = drawFromBag(base.bag, rng);
  const chosen = pickPhrase(drawn.cat, base.lastPhrases, rng);
  const x = Math.floor((GATOS_COLS - pieceWidth(drawn.cat, 0)) / 2);
  const active: GatosActive = {
    cat: drawn.cat,
    rotation: 0,
    x,
    y: 0,
    phrase: chosen.phrase,
  };
  if (fits(base.board, active.cat, active.rotation, active.x, active.y)) {
    return {
      state: {
        status: "playing",
        board: base.board,
        active,
        bag: drawn.bag,
        score: base.score,
        lines: base.lines,
        combo: base.combo,
        bestCombo: base.bestCombo,
        pieces: base.pieces,
        mistakes: base.mistakes,
        startedAt: base.startedAt,
        finishedAt: 0,
        lastDropAt: base.lastDropAt,
        lastPhrases: chosen.lastPhrases,
        finishReason: null,
      },
      events: [],
    };
  }
  const mistakes = base.mistakes + 1;
  const events: GatosEvent[] = [{ type: "overflow", cat: drawn.cat, mistakes }];
  if (mistakes >= GATOS_MAX_MISTAKES) {
    events.push({ type: "finish", reason: "mistakes" });
    return {
      state: {
        status: "finished",
        board: emptyBoard(),
        active: null,
        bag: drawn.bag,
        score: base.score,
        lines: base.lines,
        combo: 0,
        bestCombo: base.bestCombo,
        pieces: base.pieces,
        mistakes,
        startedAt: base.startedAt,
        finishedAt: now,
        lastDropAt: now,
        lastPhrases: chosen.lastPhrases,
        finishReason: "mistakes",
      },
      events,
    };
  }
  // O gato assustado foge do topo: custa 1 erro e a torre é limpa para recomeçar.
  return {
    state: {
      status: "playing",
      board: emptyBoard(),
      active,
      bag: drawn.bag,
      score: base.score,
      lines: base.lines,
      combo: 0,
      bestCombo: base.bestCombo,
      pieces: base.pieces,
      mistakes,
      startedAt: base.startedAt,
      finishedAt: 0,
      lastDropAt: now,
      lastPhrases: chosen.lastPhrases,
      finishReason: null,
    },
    events,
  };
}

export function idleGatos(): GatosState {
  return {
    status: "idle",
    board: emptyBoard(),
    active: null,
    bag: [],
    score: 0,
    lines: 0,
    combo: 0,
    bestCombo: 0,
    pieces: 0,
    mistakes: 0,
    startedAt: 0,
    finishedAt: 0,
    lastDropAt: 0,
    lastPhrases: Array.from({ length: GATOS_CATS }, () => -1),
    finishReason: null,
  };
}

export function startGatos(now: number, rng: GatosRng): GatosState {
  const base = {
    board: emptyBoard(),
    bag: [] as number[],
    lastPhrases: Array.from({ length: GATOS_CATS }, () => -1),
    score: 0,
    lines: 0,
    combo: 0,
    bestCombo: 0,
    pieces: 0,
    mistakes: 0,
    startedAt: now,
    lastDropAt: now,
  };
  return spawnPiece(base, now, rng).state;
}

export function gatosDropInterval(state: GatosState): number {
  const level = Math.floor(state.lines / GATOS_LINES_PER_LEVEL);
  return Math.max(GATOS_MIN_INTERVAL_MS, GATOS_BASE_INTERVAL_MS - level * GATOS_SPEED_STEP_MS);
}

function lockActive(
  state: GatosState,
  now: number,
  rng: GatosRng,
): { state: GatosState; events: GatosEvent[] } {
  const active = state.active;
  if (!active) return { state, events: [] };
  const board = state.board.map((row) => [...row]);
  for (const cell of gatosPieceCells(active.cat, active.rotation)) {
    const boardX = active.x + cell.x;
    const boardY = active.y + cell.y;
    const row = board[boardY];
    if (row) row[boardX] = active.cat;
  }
  const fullRows: number[] = [];
  for (let y = 0; y < GATOS_ROWS; y += 1) {
    if (board[y]!.every((value) => value !== GATOS_EMPTY)) {
      fullRows.push(y);
    }
  }
  const cleared = fullRows.length;
  const remaining = board.filter((_, index) => !fullRows.includes(index));
  const clearedBoard =
    cleared > 0
      ? [
          ...Array.from({ length: cleared }, () =>
            Array.from({ length: GATOS_COLS }, () => GATOS_EMPTY),
          ),
          ...remaining,
        ]
      : board;
  const combo = cleared > 0 ? state.combo + 1 : 0;
  const linePoints = GATOS_LINE_POINTS[cleared] ?? 0;
  const comboPoints = cleared > 0 ? Math.max(0, combo - 1) * GATOS_COMBO_BONUS : 0;
  const gained = GATOS_PIECE_POINTS + linePoints + comboPoints;
  const score = Math.min(GATOS_MAX_SCORE, state.score + gained);
  const events: GatosEvent[] = [
    {
      type: "lock",
      cat: active.cat,
      phrase: active.phrase,
      x: active.x,
      y: active.y,
      lines: cleared,
      points: gained,
      combo,
    },
  ];
  if (cleared > 0) {
    events.push({
      type: "clear",
      lines: cleared,
      rows: fullRows,
      points: linePoints + comboPoints,
      combo,
    });
  }
  const nextBase = {
    board: clearedBoard,
    bag: state.bag,
    lastPhrases: state.lastPhrases,
    score,
    lines: state.lines + cleared,
    combo,
    bestCombo: Math.max(state.bestCombo, combo),
    pieces: state.pieces + 1,
    mistakes: state.mistakes,
    startedAt: state.startedAt,
    lastDropAt: now,
  };
  const spawned = spawnPiece(nextBase, now, rng);
  return { state: spawned.state, events: [...events, ...spawned.events] };
}

export function moveGatos(
  state: GatosState,
  dx: number,
): { state: GatosState; events: GatosEvent[] } {
  if (state.status !== "playing" || !state.active) return { state, events: [] };
  const active = state.active;
  if (!fits(state.board, active.cat, active.rotation, active.x + dx, active.y)) {
    return { state, events: [] };
  }
  return {
    state: { ...state, active: { ...active, x: active.x + dx } },
    events: [{ type: "move", dx }],
  };
}

export function rotateGatos(state: GatosState): { state: GatosState; events: GatosEvent[] } {
  if (state.status !== "playing" || !state.active) return { state, events: [] };
  const active = state.active;
  const rotation = (active.rotation + 1) % 4;
  for (const kick of [0, -1, 1, -2, 2]) {
    if (fits(state.board, active.cat, rotation, active.x + kick, active.y)) {
      return {
        state: { ...state, active: { ...active, rotation, x: active.x + kick } },
        events: [{ type: "rotate" }],
      };
    }
  }
  return { state, events: [] };
}

export function dropGatos(
  state: GatosState,
  now: number,
  rng: GatosRng,
): { state: GatosState; events: GatosEvent[] } {
  if (state.status !== "playing" || !state.active) return { state, events: [] };
  const active = state.active;
  if (fits(state.board, active.cat, active.rotation, active.x, active.y + 1)) {
    return {
      state: { ...state, active: { ...active, y: active.y + 1 }, lastDropAt: now },
      events: [],
    };
  }
  return lockActive(state, now, rng);
}

export function hardDropGatos(
  state: GatosState,
  now: number,
  rng: GatosRng,
): { state: GatosState; events: GatosEvent[] } {
  if (state.status !== "playing" || !state.active) return { state, events: [] };
  const active = state.active;
  let y = active.y;
  while (fits(state.board, active.cat, active.rotation, active.x, y + 1)) {
    y += 1;
  }
  return lockActive({ ...state, active: { ...active, y } }, now, rng);
}

export function tickGatos(
  state: GatosState,
  now: number,
  rng: GatosRng,
): { state: GatosState; events: GatosEvent[] } {
  if (state.status !== "playing") return { state, events: [] };
  if (now - state.startedAt >= GATOS_MAX_DURATION_MS) {
    return finishGatos(state, now, "time");
  }
  if (!state.active) return { state, events: [] };
  if (now - state.lastDropAt < gatosDropInterval(state)) return { state, events: [] };
  const active = state.active;
  if (fits(state.board, active.cat, active.rotation, active.x, active.y + 1)) {
    return {
      state: { ...state, active: { ...active, y: active.y + 1 }, lastDropAt: now },
      events: [],
    };
  }
  return lockActive(state, now, rng);
}

export function finishGatos(
  state: GatosState,
  now: number,
  reason: GatosFinishReason = "manual",
): { state: GatosState; events: GatosEvent[] } {
  if (state.status !== "playing") return { state, events: [] };
  return {
    state: {
      ...state,
      status: "finished",
      active: null,
      finishedAt: now,
      lastDropAt: now,
      finishReason: reason,
    },
    events: [{ type: "finish", reason }],
  };
}

export function resultOfGatos(state: GatosState): GatosRunResult {
  return {
    score: state.score,
    lines: state.lines,
    pieces: state.pieces,
    mistakes: state.mistakes,
    bestCombo: state.bestCombo,
    durationMs: state.finishedAt > state.startedAt ? state.finishedAt - state.startedAt : 0,
    finishReason: state.finishReason ?? "manual",
  };
}
