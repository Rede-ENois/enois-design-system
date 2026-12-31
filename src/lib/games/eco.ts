import type { EcoEvent } from "../../types/domain/games/eco-event.js";
import type { EcoPad } from "../../types/domain/games/eco-pad.js";
import type { EcoRng } from "../../types/domain/games/eco-rng.js";
import type { EcoRunResult } from "../../types/domain/games/eco-run-result.js";
import type { EcoState } from "../../types/domain/games/eco-state.js";

/** O Eco termina no nível 12 (ou quando as 3 vidas acabam); o placar máximo é o do servidor. */
export const ECO_MAX_LEVEL = 12;
export const ECO_MAX_SCORE = 10_000;
export const ECO_START_LIVES = 3;
export const ECO_START_LENGTH = 3;

const INTRO_DELAY_MS = 450;
const REPLAY_GAP_MS = 650;
const NEXT_LEVEL_GAP_MS = 650;
const TAIL_GAP_MS = 160;
const PADS: readonly EcoPad[] = [0, 1, 2, 3];

/** RNG determinístico (mulberry32) para testes; o jogo usa Math.random. */
export function createEcoRng(seed: number): EcoRng {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

function randomPad(rng: EcoRng): EcoPad {
  const roll = Math.min(0.999999, Math.max(0, rng()));
  return PADS[Math.floor(roll * PADS.length)]!;
}

function sequenceOf(rng: EcoRng): EcoPad[] {
  return Array.from({ length: ECO_START_LENGTH }, () => randomPad(rng));
}

/** Ritmo da sequência: mais rápido a cada nível, com piso para continuar legível. */
export function ecoShowInterval(level: number): number {
  return Math.max(360, 620 - Math.max(0, level - 1) * 20);
}

export function idleEco(): EcoState {
  return {
    status: "idle",
    phase: "show",
    sequence: [],
    level: 1,
    lives: ECO_START_LIVES,
    score: 0,
    completedLevels: 0,
    mistakes: 0,
    correctPresses: 0,
    showIndex: 0,
    nextShowAt: 0,
    inputIndex: 0,
    startedAt: 0,
    finishedAt: 0,
    lastTickAt: 0,
  };
}

export function startEco(now: number, rng: EcoRng): EcoState {
  return {
    status: "playing",
    phase: "show",
    sequence: sequenceOf(rng),
    level: 1,
    lives: ECO_START_LIVES,
    score: 0,
    completedLevels: 0,
    mistakes: 0,
    correctPresses: 0,
    showIndex: 0,
    nextShowAt: now + INTRO_DELAY_MS,
    inputIndex: 0,
    startedAt: now,
    finishedAt: 0,
    lastTickAt: now,
  };
}

/**
 * Avança a reprodução da sequência. Durante a vez da pessoa não há relógio correndo, então
 * devolve o mesmo objeto (a view para de renderizar a cada quadro). Emite um pad por vez.
 */
export function tickEco(
  state: EcoState,
  now: number,
  _rng: EcoRng,
): { state: EcoState; events: EcoEvent[] } {
  if (state.status !== "playing" || state.phase !== "show") return { state, events: [] };
  if (now < state.nextShowAt) return { state, events: [] };
  if (state.showIndex < state.sequence.length) {
    const pad = state.sequence[state.showIndex]!;
    const interval = ecoShowInterval(state.level);
    const nextIndex = state.showIndex + 1;
    const nextAt = now + (nextIndex < state.sequence.length ? interval : interval + TAIL_GAP_MS);
    return {
      state: { ...state, showIndex: nextIndex, nextShowAt: nextAt, lastTickAt: now },
      events: [
        {
          type: "show",
          pad,
          index: state.showIndex,
          level: state.level,
          durationMs: Math.max(160, interval - 140),
        },
      ],
    };
  }
  return {
    state: { ...state, phase: "input", inputIndex: 0, lastTickAt: now },
    events: [{ type: "turn", level: state.level }],
  };
}

/** Uma batida em um pad: acerta, completa o nível, erra e perde vida, ou é ignorada fora da vez. */
export function pressEco(
  state: EcoState,
  pad: EcoPad,
  now: number,
  rng: EcoRng,
): { state: EcoState; events: EcoEvent[] } {
  if (state.status !== "playing" || state.phase !== "input") return { state, events: [] };
  if (!PADS.includes(pad)) return { state, events: [] };
  const expected = state.sequence[state.inputIndex];
  if (expected === undefined) return { state, events: [] };

  if (pad === expected) {
    const nextInput = state.inputIndex + 1;
    const correctPresses = state.correctPresses + 1;
    const events: EcoEvent[] = [
      {
        type: "correct",
        pad,
        index: state.inputIndex,
        progress: nextInput,
        total: state.sequence.length,
        level: state.level,
      },
    ];
    if (nextInput < state.sequence.length) {
      return {
        state: { ...state, correctPresses, inputIndex: nextInput, lastTickAt: now },
        events,
      };
    }

    const points = state.level * 100;
    const score = Math.min(ECO_MAX_SCORE, state.score + points);
    const completedLevels = state.completedLevels + 1;
    events.push({
      type: "level_complete",
      level: state.level,
      points,
      score,
      completed: state.level >= ECO_MAX_LEVEL,
    });
    if (state.level >= ECO_MAX_LEVEL) {
      events.push({ type: "finish" });
      return {
        state: {
          ...state,
          score,
          completedLevels,
          correctPresses,
          inputIndex: 0,
          status: "finished",
          finishedAt: now,
          lastTickAt: now,
        },
        events,
      };
    }
    const sequence = [...state.sequence, randomPad(rng)];
    return {
      state: {
        ...state,
        score,
        completedLevels,
        correctPresses,
        level: state.level + 1,
        sequence,
        phase: "show",
        showIndex: 0,
        inputIndex: 0,
        nextShowAt: now + NEXT_LEVEL_GAP_MS,
        lastTickAt: now,
      },
      events,
    };
  }

  const lives = state.lives - 1;
  const mistakes = state.mistakes + 1;
  const events: EcoEvent[] = [{ type: "wrong", pad, lives, level: state.level }];
  if (lives <= 0) {
    events.push({ type: "finish" });
    return {
      state: {
        ...state,
        lives: 0,
        mistakes,
        inputIndex: 0,
        status: "finished",
        finishedAt: now,
        lastTickAt: now,
      },
      events,
    };
  }
  return {
    state: {
      ...state,
      lives,
      mistakes,
      inputIndex: 0,
      phase: "show",
      showIndex: 0,
      nextShowAt: now + REPLAY_GAP_MS,
      lastTickAt: now,
    },
    events,
  };
}

export function resultOfEco(state: EcoState): EcoRunResult {
  return {
    score: state.score,
    completedLevels: state.completedLevels,
    mistakes: state.mistakes,
    correctPresses: state.correctPresses,
    durationMs: state.finishedAt > state.startedAt ? state.finishedAt - state.startedAt : 0,
  };
}

export function accuracyOfEco(state: Pick<EcoState, "correctPresses" | "mistakes">): number {
  const attempts = state.correctPresses + state.mistakes;
  return attempts === 0 ? 0 : Math.round((state.correctPresses / attempts) * 100);
}
