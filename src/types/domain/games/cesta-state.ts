import type { CestaFinishReason } from "./cesta-finish-reason.js";

/** Estado completo do Cesta: bola, mira, cesta, cestas/bola limpa, erros e placar. */
export type CestaState = {
  status: "idle" | "playing" | "finished";
  ballX: number;
  ballY: number;
  vx: number;
  vy: number;
  flying: boolean;
  rimTouched: boolean;
  aimX: number;
  aimY: number;
  aimPower: number;
  baskets: number;
  swishes: number;
  mistakes: number;
  score: number;
  startedAt: number;
  finishedAt: number;
  finishReason: CestaFinishReason | null;
  lastTickAt: number;
};
