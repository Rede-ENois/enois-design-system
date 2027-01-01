import type { CircuitoFinishReason } from "./circuito-finish-reason.js";
import type { CircuitoTile } from "./circuito-tile.js";

/** Estado completo do Circuito: quadro de tubos, cursor, quadros ligados, erros e placar. */
export type CircuitoState = {
  status: "idle" | "playing" | "finished";
  tiles: CircuitoTile[];
  cursor: number;
  boards: number;
  mistakes: number;
  score: number;
  startedAt: number;
  finishedAt: number;
  finishReason: CircuitoFinishReason | null;
  lastTickAt: number;
};
