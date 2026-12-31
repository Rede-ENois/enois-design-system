import type { NaMoscaEvent } from "../../types/domain/games/na-mosca-event.js";
import type { NaMoscaFlyKind } from "../../types/domain/games/na-mosca-fly-kind.js";
import type { NaMoscaFly } from "../../types/domain/games/na-mosca-fly.js";
import type { NaMoscaRng } from "../../types/domain/games/na-mosca-rng.js";
import type { NaMoscaRunResult } from "../../types/domain/games/na-mosca-run-result.js";
import type { NaMoscaState } from "../../types/domain/games/na-mosca-state.js";

/** Partida sem tempo limite: 3 vidas e o placar nunca passa de 50.000 (o mesmo teto do servidor). */
export const NA_MOSCA_MAX_SCORE = 50_000;
export const NA_MOSCA_START_LIVES = 3;

/** A partir daqui aparecem vespas; a dificuldade sobe de forma assintótica ao longo do tempo. */
const WASP_START_MS = 8_000;
const RAMP_MS = 35_000;

/** Tolerância de toque em volta do bicho, em coordenadas normalizadas (facilita no dedo). */
const SWAT_FORGIVENESS = 0.025;
const MIN_SPAWN_DISTANCE = 0.26;
const SPAWN_ATTEMPTS = 10;

/** RNG determinístico (mulberry32): os testes controlam a partida; o jogo usa Math.random. */
export function createNaMoscaRng(seed: number): NaMoscaRng {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

export function idleNaMosca(): NaMoscaState {
  return {
    status: "idle",
    score: 0,
    combo: 0,
    bestCombo: 0,
    hits: 0,
    misses: 0,
    escaped: 0,
    stings: 0,
    lives: NA_MOSCA_START_LIVES,
    startedAt: 0,
    finishedAt: 0,
    lastTickAt: 0,
    fly: null,
    nextFlyId: 1,
    lastSpawnX: 0.5,
    lastSpawnY: 0.5,
  };
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** 0 no início, tende a 1 com o tempo (em ~35 s já passou de 63%; em 60 s, ~82%). */
function difficultyAt(now: number, startedAt: number): number {
  return 1 - Math.exp(-Math.max(0, now - startedAt) / RAMP_MS);
}

function waspChanceAt(now: number, startedAt: number): number {
  if (now - startedAt < WASP_START_MS) return 0;
  return Math.min(0.26, 0.14 + 0.14 * difficultyAt(now, startedAt));
}

function pickKind(
  now: number,
  startedAt: number,
  previousKind: NaMoscaFlyKind | null,
  rng: NaMoscaRng,
): NaMoscaFlyKind {
  const elapsed = now - startedAt;
  const roll = rng();
  const waspChance = waspChanceAt(now, startedAt);
  if (waspChance > 0 && previousKind !== "wasp" && roll < waspChance) return "wasp";
  if (elapsed >= 3_000 && roll > 0.9) return "gold";
  return "fly";
}

function spawnFly(input: {
  now: number;
  startedAt: number;
  nextId: number;
  lastX: number;
  lastY: number;
  rng: NaMoscaRng;
  previousKind: NaMoscaFlyKind | null;
  forcedKind?: NaMoscaFlyKind;
}): NaMoscaFly {
  const difficulty = difficultyAt(input.now, input.startedAt);
  const kind =
    input.forcedKind ?? pickKind(input.now, input.startedAt, input.previousKind, input.rng);
  const radius =
    kind === "wasp"
      ? 0.085 - 0.018 * difficulty
      : kind === "gold"
        ? 0.062 - 0.016 * difficulty
        : 0.075 - 0.019 * difficulty;
  const margin = radius + 0.045;
  let x = 0.5;
  let y = 0.5;
  for (let attempt = 0; attempt < SPAWN_ATTEMPTS; attempt += 1) {
    x = margin + input.rng() * (1 - margin * 2);
    y = margin + input.rng() * (1 - margin * 2);
    if (Math.hypot(x - input.lastX, y - input.lastY) >= MIN_SPAWN_DISTANCE) break;
  }
  const baseSpeed = 0.16 + 0.34 * difficulty;
  const speed = kind === "gold" ? baseSpeed * 1.45 : kind === "wasp" ? baseSpeed * 0.75 : baseSpeed;
  const angle = input.rng() * Math.PI * 2;
  const ttl =
    kind === "wasp"
      ? 1_750 - 550 * difficulty
      : kind === "gold"
        ? 1_100 - 420 * difficulty
        : 1_500 - 800 * difficulty;
  return {
    id: input.nextId,
    kind,
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    radius,
    bornAt: input.now,
    expiresAt: input.now + ttl,
    turnAt: input.now + 240 + input.rng() * 260,
  };
}

export function startNaMosca(now: number, rng: NaMoscaRng): NaMoscaState {
  const fly = spawnFly({
    now,
    startedAt: now,
    nextId: 1,
    lastX: 0.5,
    lastY: 0.5,
    rng,
    previousKind: null,
    forcedKind: "fly",
  });
  return {
    status: "playing",
    score: 0,
    combo: 0,
    bestCombo: 0,
    hits: 0,
    misses: 0,
    escaped: 0,
    stings: 0,
    lives: NA_MOSCA_START_LIVES,
    startedAt: now,
    finishedAt: 0,
    lastTickAt: now,
    fly,
    nextFlyId: 2,
    lastSpawnX: fly.x,
    lastSpawnY: fly.y,
  };
}

function moveFly(fly: NaMoscaFly, dtMs: number, now: number, rng: NaMoscaRng): NaMoscaFly {
  let vx = fly.vx;
  let vy = fly.vy;
  let turnAt = fly.turnAt;
  if (now >= turnAt) {
    const delta = (rng() - 0.5) * 1.3;
    const cos = Math.cos(delta);
    const sin = Math.sin(delta);
    const nx = vx * cos - vy * sin;
    const ny = vx * sin + vy * cos;
    vx = nx;
    vy = ny;
    turnAt = now + 240 + rng() * 260;
  }
  let x = fly.x + (vx * dtMs) / 1_000;
  let y = fly.y + (vy * dtMs) / 1_000;
  const min = fly.radius + 0.015;
  const max = 1 - min;
  if (x < min) {
    x = min + (min - x);
    vx = Math.abs(vx);
  } else if (x > max) {
    x = max - (x - max);
    vx = -Math.abs(vx);
  }
  if (y < min) {
    y = min + (min - y);
    vy = Math.abs(vy);
  } else if (y > max) {
    y = max - (y - max);
    vy = -Math.abs(vy);
  }
  return { ...fly, x: clamp(x, min, max), y: clamp(y, min, max), vx, vy, turnAt };
}

function spawnNext(
  state: NaMoscaState,
  now: number,
  previousKind: NaMoscaFlyKind,
  rng: NaMoscaRng,
): Pick<NaMoscaState, "fly" | "nextFlyId" | "lastSpawnX" | "lastSpawnY"> {
  const fly = spawnFly({
    now,
    startedAt: state.startedAt,
    nextId: state.nextFlyId,
    lastX: state.lastSpawnX,
    lastY: state.lastSpawnY,
    rng,
    previousKind,
  });
  return {
    fly,
    nextFlyId: state.nextFlyId + 1,
    lastSpawnX: fly.x,
    lastSpawnY: fly.y,
  };
}

/**
 * Avança o relógio da partida infinita. Sempre devolve um estado novo enquanto joga (a mosca se
 * move); quando a mosca escapa, custa uma vida e nasce outra; a terceira perda encerra o jogo.
 */
export function tickNaMosca(
  state: NaMoscaState,
  now: number,
  rng: NaMoscaRng,
): { state: NaMoscaState; events: NaMoscaEvent[] } {
  if (state.status !== "playing") return { state, events: [] };
  const dtMs = clamp(now - state.lastTickAt, 0, 120);
  const fly = state.fly ? moveFly(state.fly, dtMs, now, rng) : null;
  if (fly && now >= fly.expiresAt) {
    const escaped = fly;
    const lives = state.lives - 1;
    const events: NaMoscaEvent[] = [
      { type: "escape", kind: escaped.kind, x: escaped.x, y: escaped.y },
    ];
    if (lives <= 0) {
      events.push({ type: "finish" });
      return {
        state: {
          ...state,
          status: "finished",
          fly: null,
          combo: 0,
          escaped: state.escaped + 1,
          lives: 0,
          finishedAt: now,
          lastTickAt: now,
        },
        events,
      };
    }
    const next = spawnNext(state, now, escaped.kind, rng);
    return {
      state: {
        ...state,
        ...next,
        combo: 0,
        escaped: state.escaped + 1,
        lives,
        lastTickAt: now,
      },
      events,
    };
  }
  return { state: { ...state, fly, lastTickAt: now }, events: [] };
}

/** Uma patada da raquete em (x, y) normalizado: acerta bicho, vespa ou erra o alvo. */
export function swatNaMosca(
  state: NaMoscaState,
  x: number,
  y: number,
  now: number,
  rng: NaMoscaRng,
): { state: NaMoscaState; events: NaMoscaEvent[] } {
  const evolved = tickNaMosca(state, now, rng);
  let current = evolved.state;
  const events = [...evolved.events];
  if (current.status !== "playing" || !current.fly) return { state: current, events };

  const cx = clamp(x, 0, 1);
  const cy = clamp(y, 0, 1);
  const fly = current.fly;
  const distance = Math.hypot(cx - fly.x, cy - fly.y);
  if (distance > fly.radius + SWAT_FORGIVENESS) {
    current = { ...current, combo: 0, misses: current.misses + 1 };
    events.push({ type: "miss", x: cx, y: cy });
    return { state: current, events };
  }

  if (fly.kind === "wasp") {
    const penalty = Math.min(current.score, 100);
    const lives = current.lives - 1;
    events.push({ type: "sting", x: fly.x, y: fly.y, points: penalty });
    if (lives <= 0) {
      events.push({ type: "finish" });
      return {
        state: {
          ...current,
          score: current.score - penalty,
          combo: 0,
          stings: current.stings + 1,
          lives: 0,
          status: "finished",
          fly: null,
          finishedAt: now,
          lastTickAt: now,
        },
        events,
      };
    }
    const next = spawnNext(current, now, "wasp", rng);
    return {
      state: {
        ...current,
        ...next,
        score: current.score - penalty,
        combo: 0,
        stings: current.stings + 1,
        lives,
        lastTickAt: now,
      },
      events,
    };
  }

  const next = spawnNext(current, now, fly.kind, rng);
  const lifetime = Math.max(1, fly.expiresAt - fly.bornAt);
  const remaining = clamp((fly.expiresAt - now) / lifetime, 0, 1);
  const combo = current.combo + 1;
  const base = 50 + Math.round(100 * remaining) + Math.min(combo - 1, 15) * 10;
  const points = base * (fly.kind === "gold" ? 3 : 1);
  current = {
    ...current,
    ...next,
    score: Math.min(NA_MOSCA_MAX_SCORE, current.score + points),
    combo,
    bestCombo: Math.max(current.bestCombo, combo),
    hits: current.hits + 1,
    lastTickAt: now,
  };
  events.push({ type: "hit", kind: fly.kind, x: fly.x, y: fly.y, points, combo });
  return { state: current, events };
}

export function resultOfNaMosca(state: NaMoscaState): NaMoscaRunResult {
  return {
    score: state.score,
    hits: state.hits,
    misses: state.misses,
    escaped: state.escaped,
    stings: state.stings,
    bestCombo: state.bestCombo,
    durationMs: state.finishedAt > state.startedAt ? state.finishedAt - state.startedAt : 0,
  };
}

export function accuracyOfNaMosca(state: Pick<NaMoscaState, "hits" | "misses">): number {
  const attempts = state.hits + state.misses;
  return attempts === 0 ? 0 : Math.round((state.hits / attempts) * 100);
}
