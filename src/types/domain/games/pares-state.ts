import type { ParesCard } from "./pares-card.js";

/** Estado puro de Pares: tabuleiro 4×4, cartas reveladas, erros, combo e placar. */
export type ParesState = {
  status: "idle" | "playing" | "finished";
  cards: ParesCard[];
  flipped: number[];
  hidingAt: number;
  score: number;
  combo: number;
  bestCombo: number;
  pairsFound: number;
  mistakes: number;
  moves: number;
  startedAt: number;
  finishedAt: number;
  lastTickAt: number;
};
