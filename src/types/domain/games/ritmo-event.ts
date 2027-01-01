import type { RitmoLane } from "./ritmo-lane.js";

export type RitmoEvent =
  | { type: "hit"; lane: RitmoLane; perfect: boolean; points: number; combo: number }
  | { type: "miss"; lane: RitmoLane; misses: number }
  | { type: "wrong"; lane: RitmoLane; misses: number }
  | { type: "finish" };
