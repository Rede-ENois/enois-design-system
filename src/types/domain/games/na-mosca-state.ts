import type { NaMoscaFly } from "./na-mosca-fly.js";

/**
 * Estado de uma partida infinita de Na Mosca. Puro: sem DOM, sem timers, sem relógio global.
 * A partida acaba quando as vidas chegam a zero (mosca que escapa ou vespa acertada).
 */
export type NaMoscaState = {
  status: "idle" | "playing" | "finished";
  score: number;
  combo: number;
  bestCombo: number;
  hits: number;
  misses: number;
  escaped: number;
  stings: number;
  lives: number;
  startedAt: number;
  finishedAt: number;
  lastTickAt: number;
  fly: NaMoscaFly | null;
  nextFlyId: number;
  lastSpawnX: number;
  lastSpawnY: number;
};
