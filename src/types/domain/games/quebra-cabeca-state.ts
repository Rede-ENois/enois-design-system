import type { QuebraCabecaFinishReason } from "./quebra-cabeca-finish-reason.js";
import type { QuebraCabecaSize } from "./quebra-cabeca-size.js";

/** Estado completo do Quebra-cabeça: tabuleiro, jogadas do quadro, placar e relógio. */
export type QuebraCabecaState = {
  status: "idle" | "playing" | "finished";
  size: QuebraCabecaSize;
  tiles: number[];
  empty: number;
  moves: number;
  moveLimit: number;
  boards: number;
  mistakes: number;
  score: number;
  startedAt: number;
  finishedAt: number;
  finishReason: QuebraCabecaFinishReason | null;
  lastTickAt: number;
};
