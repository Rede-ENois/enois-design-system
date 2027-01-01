import type { DesviaEntity } from "./desvia-entity.js";
import type { DesviaFinishReason } from "./desvia-finish-reason.js";

/** Estado puro do Desvia: nave, entidades caindo, pontos, batidas e relógio da rota. */
export type DesviaState = {
  status: "idle" | "playing" | "finished";
  shipX: number;
  steer: -1 | 0 | 1;
  entities: DesviaEntity[];
  nextEntityId: number;
  nextMeteorAt: number;
  nextStarAt: number;
  meteorCount: number;
  starSpawnCount: number;
  stars: number;
  nearMisses: number;
  mistakes: number;
  bonusScore: number;
  score: number;
  startedAt: number;
  finishedAt: number;
  invulnerableUntil: number;
  finishReason: DesviaFinishReason | null;
  lastTickAt: number;
};
