import type { RitmoNote } from "./ritmo-note.js";

/** Estado puro do Ritmo: música de 18 s, notas, acertos, erros e combo. */
export type RitmoState = {
  status: "idle" | "playing" | "finished";
  notes: RitmoNote[];
  score: number;
  combo: number;
  bestCombo: number;
  hits: number;
  perfects: number;
  mistakes: number;
  startedAt: number;
  finishedAt: number;
  endsAt: number;
  lastTickAt: number;
};
