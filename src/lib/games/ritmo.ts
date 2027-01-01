import type { RitmoEvent } from "../../types/domain/games/ritmo-event.js";
import type { RitmoLane } from "../../types/domain/games/ritmo-lane.js";
import type { RitmoNote } from "../../types/domain/games/ritmo-note.js";
import type { RitmoRng } from "../../types/domain/games/ritmo-rng.js";
import type { RitmoRunResult } from "../../types/domain/games/ritmo-run-result.js";
import type { RitmoState } from "../../types/domain/games/ritmo-state.js";

/** Ritmo: música de 18 s em 4 faixas; 3 erros (nota perdida ou aperto vazio) encerram. */
export const RITMO_SONG_MS = 18_000;
export const RITMO_FIRST_NOTE_MS = 1_800;
export const RITMO_APPROACH_MS = 1_500;
export const RITMO_HIT_WINDOW_MS = 120;
export const RITMO_PERFECT_WINDOW_MS = 55;
export const RITMO_MAX_MISTAKES = 3;
export const RITMO_MAX_SCORE = 10_000;
export const RITMO_HIT_POINTS = 100;
export const RITMO_PERFECT_POINTS = 150;

export function createRitmoRng(seed: number): RitmoRng {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

function randomLane(rng: RitmoRng): RitmoLane {
  const roll = Math.min(0.999999, Math.max(0, rng()));
  return Math.floor(roll * 4) as RitmoLane;
}

/** Gera a música determinística (mesma seed = mesma sequência de notas). */
export function generateRitmoChart(rng: RitmoRng): RitmoNote[] {
  const notes: RitmoNote[] = [];
  let at = RITMO_FIRST_NOTE_MS;
  let lastLane = -1;
  let id = 1;
  while (at <= RITMO_SONG_MS - 1_100) {
    let lane = randomLane(rng);
    if (lane === lastLane) lane = ((lane + 1 + (Math.floor(rng() * 3) % 3)) % 4) as RitmoLane;
    notes.push({ id: id++, lane, hitAt: at, status: "pending" });
    lastLane = lane;
    const gap = Math.max(420, 720 - notes.length * 10);
    at += gap;
  }
  return notes;
}

export function idleRitmo(): RitmoState {
  return {
    status: "idle",
    notes: [],
    score: 0,
    combo: 0,
    bestCombo: 0,
    hits: 0,
    perfects: 0,
    mistakes: 0,
    startedAt: 0,
    finishedAt: 0,
    endsAt: 0,
    lastTickAt: 0,
  };
}

export function startRitmo(now: number, rng: RitmoRng): RitmoState {
  return {
    status: "playing",
    notes: generateRitmoChart(rng),
    score: 0,
    combo: 0,
    bestCombo: 0,
    hits: 0,
    perfects: 0,
    mistakes: 0,
    startedAt: now,
    finishedAt: 0,
    endsAt: now + RITMO_SONG_MS,
    lastTickAt: now,
  };
}

/** Avança o relógio: marca notas vencidas como perdidas e encerra no fim da música ou 3 erros. */
export function tickRitmo(
  state: RitmoState,
  now: number,
  _rng: RitmoRng,
): { state: RitmoState; events: RitmoEvent[] } {
  if (state.status !== "playing") return { state, events: [] };
  const elapsed = now - state.startedAt;
  const events: RitmoEvent[] = [];
  let mistakes = state.mistakes;
  let combo = state.combo;
  let changed = false;
  let finished = false;
  const notes = state.notes.map((note) => {
    if (finished || note.status !== "pending" || elapsed <= note.hitAt + RITMO_HIT_WINDOW_MS) {
      return note;
    }
    changed = true;
    mistakes += 1;
    combo = 0;
    events.push({ type: "miss", lane: note.lane, misses: mistakes });
    if (mistakes >= RITMO_MAX_MISTAKES) {
      finished = true;
    }
    return { ...note, status: "missed" as const };
  });
  if (finished) {
    events.push({ type: "finish" });
    return {
      state: {
        ...state,
        notes,
        mistakes,
        combo: 0,
        status: "finished",
        finishedAt: now,
        lastTickAt: now,
      },
      events,
    };
  }
  if (now >= state.endsAt) {
    events.push({ type: "finish" });
    return {
      state: {
        ...state,
        notes,
        mistakes,
        combo,
        status: "finished",
        finishedAt: state.endsAt,
        lastTickAt: now,
      },
      events,
    };
  }
  return {
    state: {
      ...state,
      notes: changed ? notes : state.notes,
      mistakes,
      combo,
      lastTickAt: now,
    },
    events,
  };
}

/** Aperto numa faixa: acerta a nota na janela, ou conta erro (aperto vazio). */
export function pressRitmo(
  state: RitmoState,
  lane: RitmoLane,
  now: number,
  rng: RitmoRng,
): { state: RitmoState; events: RitmoEvent[] } {
  const evolved = tickRitmo(state, now, rng);
  let current = evolved.state;
  const events = [...evolved.events];
  if (current.status !== "playing") return { state: current, events };
  const elapsed = now - current.startedAt;
  let target: RitmoNote | null = null;
  let bestDiff = Infinity;
  for (const note of current.notes) {
    if (note.status !== "pending" || note.lane !== lane) continue;
    const diff = Math.abs(elapsed - note.hitAt);
    if (diff <= RITMO_HIT_WINDOW_MS && diff < bestDiff) {
      target = note;
      bestDiff = diff;
    }
  }
  if (!target) {
    const mistakes = current.mistakes + 1;
    events.push({ type: "wrong", lane, misses: mistakes });
    if (mistakes >= RITMO_MAX_MISTAKES) {
      events.push({ type: "finish" });
      return {
        state: {
          ...current,
          mistakes,
          combo: 0,
          status: "finished",
          finishedAt: now,
          lastTickAt: now,
        },
        events,
      };
    }
    return { state: { ...current, mistakes, combo: 0, lastTickAt: now }, events };
  }
  const perfect = bestDiff <= RITMO_PERFECT_WINDOW_MS;
  const combo = current.combo + 1;
  const points =
    (perfect ? RITMO_PERFECT_POINTS : RITMO_HIT_POINTS) + Math.min(current.combo, 10) * 10;
  const targetId = target.id;
  current = {
    ...current,
    notes: current.notes.map((note) => (note.id === targetId ? { ...note, status: "hit" } : note)),
    score: Math.min(RITMO_MAX_SCORE, current.score + points),
    combo,
    bestCombo: Math.max(current.bestCombo, combo),
    hits: current.hits + 1,
    perfects: current.perfects + (perfect ? 1 : 0),
    lastTickAt: now,
  };
  events.push({ type: "hit", lane, perfect, points, combo });
  return { state: current, events };
}

export function finishRitmo(
  state: RitmoState,
  now: number,
): { state: RitmoState; events: RitmoEvent[] } {
  if (state.status !== "playing") return { state, events: [] };
  return {
    state: { ...state, status: "finished", finishedAt: now, lastTickAt: now },
    events: [{ type: "finish" }],
  };
}

export function resultOfRitmo(state: RitmoState): RitmoRunResult {
  return {
    score: state.score,
    hits: state.hits,
    perfects: state.perfects,
    mistakes: state.mistakes,
    bestCombo: state.bestCombo,
    durationMs: state.finishedAt > state.startedAt ? state.finishedAt - state.startedAt : 0,
  };
}

export function accuracyOfRitmo(state: Pick<RitmoState, "hits" | "mistakes">): number {
  const total = state.hits + state.mistakes;
  return total === 0 ? 0 : Math.round((state.hits / total) * 100);
}
