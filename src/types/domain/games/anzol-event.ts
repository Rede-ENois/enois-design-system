import type { AnzolSpecies } from "./anzol-species.js";

/** Eventos do motor do Anzol para som, animação, números flutuantes e fim de partida. */
export type AnzolEvent =
  | {
      type: "catch";
      species: AnzolSpecies;
      perfect: boolean;
      points: number;
      combo: number;
      x: number;
      y: number;
    }
  | {
      type: "miss";
      reason: "empty" | "trash" | "escaped";
      misses: number;
      x: number;
      y: number;
    }
  | { type: "finish" };
