import type { LabirintoFinishReason } from "./labirinto-finish-reason.js";
import type { LabirintoGrid } from "./labirinto-grid.js";
import type { LabirintoStar } from "./labirinto-star.js";

/** Estado completo do Labirinto: tabuleiro, bolinha, inclinação, estrelas e placar. */
export type LabirintoState = {
  status: "idle" | "playing" | "finished";
  grid: LabirintoGrid;
  ballX: number;
  ballY: number;
  vx: number;
  vy: number;
  tiltX: number;
  tiltY: number;
  stars: LabirintoStar[];
  rooms: number;
  starsCollected: number;
  mistakes: number;
  score: number;
  startedAt: number;
  finishedAt: number;
  finishReason: LabirintoFinishReason | null;
  lastTickAt: number;
  respawnUntil: number;
};
