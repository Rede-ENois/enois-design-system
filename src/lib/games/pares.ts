import type { ParesCard } from "../../types/domain/games/pares-card.js";
import type { ParesEvent } from "../../types/domain/games/pares-event.js";
import type { ParesRng } from "../../types/domain/games/pares-rng.js";
import type { ParesRunResult } from "../../types/domain/games/pares-run-result.js";
import type { ParesState } from "../../types/domain/games/pares-state.js";

/** Pares: 8 pares (16 cartas) num 4×4; cada erro (par errado) custa uma vida e devolve faíscas. */
export const PARES_PAIRS = 8;
export const PARES_CARDS = 16;
export const PARES_MAX_MISTAKES = 3;
export const PARES_MAX_SCORE = 5_000;
export const PARES_PAIR_POINTS = 100;
export const PARES_COMBO_STEP = 20;
export const PARES_COMPLETE_BONUS = 200;
export const PARES_MISMATCH_SHOW_MS = 1_000;
export const PARES_PREVIEW_MS = 5_000;

export function createParesRng(seed: number): ParesRng {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

/** Embaralha 8 símbolos em pares (Fisher-Yates determinístico com a seed). */
export function buildParesDeck(rng: ParesRng): ParesCard[] {
  const symbols = Array.from({ length: PARES_PAIRS }, (_, index) => [index, index]).flat();
  for (let i = symbols.length - 1; i > 0; i -= 1) {
    const roll = Math.min(0.999999, Math.max(0, rng()));
    const j = Math.floor(roll * (i + 1));
    const swap = symbols[i]!;
    symbols[i] = symbols[j]!;
    symbols[j] = swap;
  }
  return symbols.map((symbol, index) => ({ id: index + 1, symbol, matched: false }));
}

export function idlePares(): ParesState {
  return {
    status: "idle",
    cards: [],
    flipped: [],
    previewUntil: 0,
    hidingAt: 0,
    score: 0,
    combo: 0,
    bestCombo: 0,
    pairsFound: 0,
    mistakes: 0,
    moves: 0,
    startedAt: 0,
    finishedAt: 0,
    lastTickAt: 0,
  };
}

export function startPares(now: number, rng: ParesRng): ParesState {
  return {
    status: "playing",
    cards: buildParesDeck(rng),
    flipped: [],
    previewUntil: now + PARES_PREVIEW_MS,
    hidingAt: 0,
    score: 0,
    combo: 0,
    bestCombo: 0,
    pairsFound: 0,
    mistakes: 0,
    moves: 0,
    startedAt: now,
    finishedAt: 0,
    lastTickAt: now,
  };
}

/** Atualiza o relógio (para o HUD) e esconde o par errado depois do tempo de memorização. */
export function tickPares(
  state: ParesState,
  now: number,
  _rng: ParesRng,
): { state: ParesState; events: ParesEvent[] } {
  if (state.status !== "playing") {
    return { state, events: [] };
  }
  if (state.previewUntil > 0) {
    if (now < state.previewUntil) {
      if (now - state.lastTickAt < 250) {
        return { state, events: [] };
      }
      return { state: { ...state, lastTickAt: now }, events: [] };
    }
    return {
      state: { ...state, previewUntil: 0, flipped: [], hidingAt: 0, lastTickAt: now },
      events: [],
    };
  }
  if (state.hidingAt > 0 && now >= state.hidingAt) {
    return { state: { ...state, flipped: [], hidingAt: 0, lastTickAt: now }, events: [] };
  }
  if (now - state.lastTickAt < 250) {
    return { state, events: [] };
  }
  return { state: { ...state, lastTickAt: now }, events: [] };
}

export function flipPares(
  state: ParesState,
  index: number,
  now: number,
  rng: ParesRng,
): { state: ParesState; events: ParesEvent[] } {
  if (state.status !== "playing" || index < 0 || index >= PARES_CARDS) {
    return { state, events: [] };
  }
  const evolved = tickPares(state, now, rng).state;
  if (evolved.previewUntil > 0) {
    return { state: evolved, events: [] };
  }
  const card = evolved.cards[index];
  if (!card || card.matched || evolved.flipped.includes(index) || evolved.flipped.length >= 2) {
    return { state: evolved, events: [] };
  }
  const events: ParesEvent[] = [{ type: "flip", index }];
  if (evolved.flipped.length === 0) {
    return {
      state: { ...evolved, flipped: [index], hidingAt: 0, lastTickAt: now },
      events,
    };
  }
  const first = evolved.flipped[0]!;
  const firstCard = evolved.cards[first]!;
  const moves = evolved.moves + 1;
  if (firstCard.symbol === card.symbol) {
    const cards = evolved.cards.map((item, itemIndex) =>
      itemIndex === first || itemIndex === index ? { ...item, matched: true } : item,
    );
    const combo = evolved.combo + 1;
    const points = PARES_PAIR_POINTS + Math.min(evolved.combo, PARES_PAIRS - 1) * PARES_COMBO_STEP;
    const pairsFound = evolved.pairsFound + 1;
    let score = Math.min(PARES_MAX_SCORE, evolved.score + points);
    events.push({ type: "match", indexes: [first, index], points, combo });
    const completed = pairsFound >= PARES_PAIRS;
    if (completed) {
      score = Math.min(PARES_MAX_SCORE, score + PARES_COMPLETE_BONUS);
      events.push({ type: "finish" });
    }
    return {
      state: {
        ...evolved,
        cards,
        flipped: [],
        hidingAt: 0,
        score,
        combo,
        bestCombo: Math.max(evolved.bestCombo, combo),
        pairsFound,
        moves,
        status: completed ? "finished" : "playing",
        finishedAt: completed ? now : evolved.finishedAt,
        lastTickAt: now,
      },
      events,
    };
  }
  const mistakes = evolved.mistakes + 1;
  events.push({ type: "mismatch", indexes: [first, index], mistakes });
  const finished = mistakes >= PARES_MAX_MISTAKES;
  if (finished) events.push({ type: "finish" });
  return {
    state: {
      ...evolved,
      flipped: [first, index],
      hidingAt: finished ? 0 : now + PARES_MISMATCH_SHOW_MS,
      combo: 0,
      mistakes,
      moves,
      status: finished ? "finished" : "playing",
      finishedAt: finished ? now : evolved.finishedAt,
      lastTickAt: now,
    },
    events,
  };
}

export function finishPares(
  state: ParesState,
  now: number,
): { state: ParesState; events: ParesEvent[] } {
  if (state.status !== "playing") return { state, events: [] };
  return {
    state: {
      ...state,
      status: "finished",
      finishedAt: now,
      previewUntil: 0,
      flipped: [],
      hidingAt: 0,
      lastTickAt: now,
    },
    events: [{ type: "finish" }],
  };
}

export function resultOfPares(state: ParesState): ParesRunResult {
  return {
    score: state.score,
    pairsFound: state.pairsFound,
    mistakes: state.mistakes,
    moves: state.moves,
    bestCombo: state.bestCombo,
    durationMs: state.finishedAt > state.startedAt ? state.finishedAt - state.startedAt : 0,
  };
}
