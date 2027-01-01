import type { GatosActive } from "./gatos-active.js";
import type { GatosBoard } from "./gatos-board.js";
import type { GatosFinishReason } from "./gatos-finish-reason.js";

/** Estado puro do Gatos: tabuleiro, peça ativa, bolsa 7-bag, placar, linhas, erros e relógio. */
export type GatosState = {
  status: "idle" | "playing" | "finished";
  board: GatosBoard;
  active: GatosActive | null;
  bag: number[];
  score: number;
  lines: number;
  combo: number;
  bestCombo: number;
  pieces: number;
  mistakes: number;
  startedAt: number;
  finishedAt: number;
  lastDropAt: number;
  phraseBags: number[][];
  finishReason: GatosFinishReason | null;
};
