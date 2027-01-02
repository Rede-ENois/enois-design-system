import type { AnzolEntity } from "../../types/domain/games/anzol-entity.js";
import type { AnzolEvent } from "../../types/domain/games/anzol-event.js";
import type { AnzolRng } from "../../types/domain/games/anzol-rng.js";
import type { AnzolRunResult } from "../../types/domain/games/anzol-run-result.js";
import type { AnzolSpecies } from "../../types/domain/games/anzol-species.js";
import type { AnzolState } from "../../types/domain/games/anzol-state.js";

/**
 * Anzol: fish cross the hook from either side and you strike when their center is over the hook.
 * Trash must be left alone. Three mistakes (empty strike, hooked trash, escaped fish) end the run;
 * the game has no automatic timer and can also be ended manually.
 */
export const ANZOL_MAX_SCORE = 10_000;
export const ANZOL_MAX_MISTAKES = 3;
export const ANZOL_HOOK_X = 0.5;
/** Janelas de fisga em pixels CSS: o peixe tem 48 px de sprite e o anzol tem 84 px de diâmetro. */
export const ANZOL_GOOD_WINDOW_PX = 38;
export const ANZOL_PERFECT_WINDOW_PX = 14;
export const ANZOL_REFERENCE_WIDTH_PX = 500;
/**
 * Frações antigas da largura da arena (mantidas por compatibilidade). Elas cresciam com a tela:
 * no desktop o peixe era fisgado a até ~54 px do centro; a fisga agora usa as janelas em px.
 */
export const ANZOL_GOOD_WINDOW = 0.085;
export const ANZOL_PERFECT_WINDOW = 0.032;
export const ANZOL_FIRST_SPAWN_MS = 350;
/** Teto por quadro: 250 ms como no Desvia, para 4–120 FPS jogarem no mesmo ritmo. */
export const ANZOL_MAX_FRAME_MS = 250;

const SPAWN_EDGE_X = 1.12;
const SPAWN_DELAY_BASE_MS = 560;
const SPAWN_DELAY_JITTER_MS = 180;

const SPECIES_POINTS: Record<AnzolSpecies, { good: number; perfect: number }> = {
  common: { good: 80, perfect: 140 },
  fast: { good: 120, perfect: 200 },
  golden: { good: 220, perfect: 320 },
  trash: { good: 0, perfect: 0 },
};

const SPECIES_SPEED: Record<AnzolSpecies, number> = {
  common: 0.26,
  fast: 0.42,
  golden: 0.32,
  trash: 0.24,
};

/** Deterministic mulberry32 RNG for tests; the game itself uses Math.random. */
export function createAnzolRng(seed: number): AnzolRng {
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

/** Difficulty ramps with catches but caps so a fast fish still gives a fair window. */
export function anzolSpeedScale(caught: number): number {
  return 1 + Math.min(0.45, Math.max(0, caught) * 0.03);
}

function spawnDelay(rng: AnzolRng, caught: number): number {
  const base = Math.max(360, SPAWN_DELAY_BASE_MS - caught * 14);
  return base + clamp(rng(), 0, 1) * SPAWN_DELAY_JITTER_MS;
}

function pickSpecies(
  rng: AnzolRng,
  spawnCount: number,
  lastSpecies: AnzolSpecies | null,
): AnzolSpecies {
  if (spawnCount === 0) return "common";
  const roll = clamp(rng(), 0, 0.999999);
  const goldenChance = spawnCount >= 2 ? 0.12 : 0;
  const fastChance = 0.28;
  const trashChance = spawnCount >= 2 ? 0.14 : 0;
  let species: AnzolSpecies = "common";
  if (roll < goldenChance) {
    species = "golden";
  } else if (roll < goldenChance + fastChance) {
    species = "fast";
  } else if (roll < goldenChance + fastChance + trashChance) {
    species = "trash";
  }
  if ((species === "trash" || species === "golden") && species === lastSpecies) {
    return "common";
  }
  return species;
}

function createEntity(state: AnzolState, now: number, rng: AnzolRng): AnzolEntity {
  const species = pickSpecies(rng, state.spawnCount, state.lastSpecies);
  const direction: 1 | -1 = clamp(rng(), 0, 0.999999) < 0.5 ? 1 : -1;
  const speed =
    SPECIES_SPEED[species] *
    anzolSpeedScale(state.caught) *
    (0.92 + clamp(rng(), 0, 0.999999) * 0.16);
  return {
    id: state.nextEntityId,
    species,
    x: direction === 1 ? -SPAWN_EDGE_X : SPAWN_EDGE_X,
    y: 0.44 + clamp(rng(), 0, 0.999999) * 0.12,
    speed,
    direction,
    spawnedAt: now,
  };
}

function missAndMaybeFinish(
  state: AnzolState,
  now: number,
  rng: AnzolRng,
  reason: "empty" | "trash" | "escaped",
  x: number,
  y: number,
  events: AnzolEvent[],
): { state: AnzolState; events: AnzolEvent[] } {
  const misses = state.misses + 1;
  events.push({ type: "miss", reason, misses, x, y });
  const base: AnzolState = {
    ...state,
    entity: null,
    misses,
    combo: 0,
    lastTickAt: now,
  };
  if (misses >= ANZOL_MAX_MISTAKES) {
    events.push({ type: "finish" });
    return {
      state: { ...base, status: "finished", finishedAt: now, nextSpawnAt: 0 },
      events,
    };
  }
  return {
    state: { ...base, nextSpawnAt: now + spawnDelay(rng, state.caught) },
    events,
  };
}

export function idleAnzol(): AnzolState {
  return {
    status: "idle",
    entity: null,
    nextEntityId: 1,
    nextSpawnAt: 0,
    spawnCount: 0,
    lastSpecies: null,
    score: 0,
    combo: 0,
    bestCombo: 0,
    caught: 0,
    perfects: 0,
    misses: 0,
    startedAt: 0,
    finishedAt: 0,
    lastTickAt: 0,
  };
}

export function startAnzol(now: number, _rng: AnzolRng): AnzolState {
  return {
    status: "playing",
    entity: null,
    nextEntityId: 1,
    nextSpawnAt: now + ANZOL_FIRST_SPAWN_MS,
    spawnCount: 0,
    lastSpecies: null,
    score: 0,
    combo: 0,
    bestCombo: 0,
    caught: 0,
    perfects: 0,
    misses: 0,
    startedAt: now,
    finishedAt: 0,
    lastTickAt: now,
  };
}

/** Advances the clock: spawns the next entity, moves it across the arena, and resolves escapes. */
export function tickAnzol(
  state: AnzolState,
  now: number,
  rng: AnzolRng,
): { state: AnzolState; events: AnzolEvent[] } {
  if (state.status !== "playing") return { state, events: [] };
  if (!state.entity) {
    if (now < state.nextSpawnAt) {
      return { state, events: [] };
    }
    const spawnedAt = state.nextSpawnAt;
    const created = createEntity(state, spawnedAt, rng);
    const advanceMs = clamp(now - spawnedAt, 0, ANZOL_MAX_FRAME_MS);
    const entity =
      advanceMs > 0
        ? { ...created, x: created.x + created.direction * created.speed * (advanceMs / 1_000) }
        : created;
    return {
      state: {
        ...state,
        entity,
        nextEntityId: state.nextEntityId + 1,
        spawnCount: state.spawnCount + 1,
        lastSpecies: entity.species,
        lastTickAt: now,
      },
      events: [],
    };
  }
  const dtMs = clamp(now - state.lastTickAt, 0, ANZOL_MAX_FRAME_MS);
  if (dtMs <= 0) return { state, events: [] };
  const entity = state.entity;
  const x = entity.x + entity.direction * entity.speed * (dtMs / 1_000);
  const escaped =
    (entity.direction === 1 && x > SPAWN_EDGE_X) || (entity.direction === -1 && x < -SPAWN_EDGE_X);
  if (!escaped) {
    return {
      state: { ...state, entity: { ...entity, x }, lastTickAt: now },
      events: [],
    };
  }
  if (entity.species === "trash") {
    return {
      state: {
        ...state,
        entity: null,
        nextSpawnAt: now + spawnDelay(rng, state.caught),
        lastTickAt: now,
      },
      events: [],
    };
  }
  return missAndMaybeFinish(state, now, rng, "escaped", clamp(x, 0, 1), entity.y, []);
}

/** Strike: catches a fish inside the hook window, or costs a mistake (empty/trash/too early). */
export function hookAnzol(
  state: AnzolState,
  now: number,
  rng: AnzolRng,
  arenaWidthPx?: number,
): { state: AnzolState; events: AnzolEvent[] } {
  const evolved = tickAnzol(state, now, rng);
  const current = evolved.state;
  const events = [...evolved.events];
  if (current.status !== "playing") return { state: current, events };
  const entity = current.entity;
  if (!entity) {
    return missAndMaybeFinish(current, now, rng, "empty", ANZOL_HOOK_X, 0.5, events);
  }
  const width =
    arenaWidthPx !== undefined && Number.isFinite(arenaWidthPx) && arenaWidthPx > 0
      ? arenaWidthPx
      : ANZOL_REFERENCE_WIDTH_PX;
  const diffPx = Math.abs(entity.x - ANZOL_HOOK_X) * width;
  if (entity.species === "trash") {
    const reason = diffPx <= ANZOL_GOOD_WINDOW_PX + 1e-6 ? "trash" : "empty";
    return missAndMaybeFinish(current, now, rng, reason, entity.x, entity.y, events);
  }
  if (diffPx > ANZOL_GOOD_WINDOW_PX + 1e-6) {
    return missAndMaybeFinish(current, now, rng, "empty", entity.x, entity.y, events);
  }
  const perfect = diffPx <= ANZOL_PERFECT_WINDOW_PX + 1e-6;
  const points = SPECIES_POINTS[entity.species][perfect ? "perfect" : "good"];
  const combo = current.combo + 1;
  const total = Math.min(ANZOL_MAX_SCORE, current.score + points + Math.min(combo, 10) * 10);
  const finalPoints = total - current.score;
  events.push({
    type: "catch",
    species: entity.species,
    perfect,
    points: finalPoints,
    combo,
    x: entity.x,
    y: entity.y,
  });
  return {
    state: {
      ...current,
      entity: null,
      score: total,
      combo,
      bestCombo: Math.max(current.bestCombo, combo),
      caught: current.caught + 1,
      perfects: current.perfects + (perfect ? 1 : 0),
      nextSpawnAt: now + spawnDelay(rng, current.caught + 1),
      lastTickAt: now,
    },
    events,
  };
}

/** Ends the run manually, keeping the score and the real duration. */
export function finishAnzol(
  state: AnzolState,
  now: number,
): { state: AnzolState; events: AnzolEvent[] } {
  if (state.status !== "playing") return { state, events: [] };
  return {
    state: { ...state, status: "finished", finishedAt: now, lastTickAt: now },
    events: [{ type: "finish" }],
  };
}

export function resultOfAnzol(state: AnzolState): AnzolRunResult {
  return {
    score: state.score,
    caught: state.caught,
    perfects: state.perfects,
    mistakes: state.misses,
    bestCombo: state.bestCombo,
    durationMs: state.finishedAt > state.startedAt ? state.finishedAt - state.startedAt : 0,
  };
}

export function accuracyOfAnzol(state: Pick<AnzolState, "caught" | "misses">): number {
  const total = state.caught + state.misses;
  return total === 0 ? 0 : Math.round((state.caught / total) * 100);
}
