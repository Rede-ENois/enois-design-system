import type { TracoFinishReason } from "./traco-finish-reason.js";
import type { TracoObstacle } from "./traco-obstacle.js";
import type { TracoPoint } from "./traco-point.js";

/** Estado completo do Traço: bola, cesta, obstáculos, traço desenhado, salas e placar. */
export type TracoState = {
  status: "idle" | "playing" | "finished";
  ballX: number;
  ballY: number;
  vx: number;
  vy: number;
  flying: boolean;
  stroke: TracoPoint[];
  startX: number;
  startY: number;
  cupX: number;
  cupY: number;
  obstacles: TracoObstacle[];
  rooms: number;
  mistakes: number;
  score: number;
  restMs: number;
  startedAt: number;
  finishedAt: number;
  finishReason: TracoFinishReason | null;
  lastTickAt: number;
};
