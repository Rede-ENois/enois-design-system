import type { NaMoscaFly } from "./na-mosca-fly.js";

/** Estado completo de uma partida de Na Mosca. Puro: sem DOM, sem timers, sem relógio global. */
export type NaMoscaState = {
  status: "idle" | "playing" | "finished";
  score: number;
  combo: number;
  bestCombo: number;
  hits: number;
  misses: number;
  escaped: number;
  stings: number;
  startedAt: number;
  endsAt: number;
  lastTickAt: number;
  fly: NaMoscaFly | null;
  nextFlyId: number;
  lastSpawnX: number;
  lastSpawnY: number;
};
