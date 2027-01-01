import type { RitmoLane } from "./ritmo-lane.js";

/** Uma nota da música: faixa, instante (ms desde o início) e se já foi resolvida. */
export type RitmoNote = {
  id: number;
  lane: RitmoLane;
  hitAt: number;
  status: "pending" | "hit" | "missed";
};
