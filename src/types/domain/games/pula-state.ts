import type { PulaEntity } from "./pula-entity.js";
import type { PulaFinishReason } from "./pula-finish-reason.js";

/** Estado completo do Pula: corredor, pulo, entidades, moedas, erros e placar. */
export type PulaState = {
  status: "idle" | "playing" | "finished";
  playerY: number;
  vy: number;
  grounded: boolean;
  entities: PulaEntity[];
  nextEntityId: number;
  nextObstacleAt: number;
  nextCoinAt: number;
  coins: number;
  mistakes: number;
  bonusScore: number;
  score: number;
  startedAt: number;
  finishedAt: number;
  finishReason: PulaFinishReason | null;
  invulnerableUntil: number;
  lastTickAt: number;
};
