import type { DesviaEntity } from "./desvia-entity.js";
import type { DesviaFinishReason } from "./desvia-finish-reason.js";

/** Mutable working copy used inside tickDesvia substeps (internal to the engine). */
export type DesviaWork = {
  shipX: number;
  shipY: number;
  vx: number;
  vy: number;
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
  invulnerableUntil: number;
  finished: boolean;
  finishReason: DesviaFinishReason | null;
  finishedAt: number;
};
