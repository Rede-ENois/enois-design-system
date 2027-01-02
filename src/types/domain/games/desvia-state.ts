import type { DesviaEntity } from "./desvia-entity.js";
import type { DesviaFinishReason } from "./desvia-finish-reason.js";

/** Estado puro do Desvia: nave, entidades caindo, pontos, batidas e relógio da rota. */
export type DesviaState = {
  status: "idle" | "playing" | "finished";
  shipX: number;
  /** Vertical position as a fraction of arena height; absent in old snapshots means DESVIA_SHIP_Y. */
  shipY?: number;
  steer: -1 | 0 | 1;
  /** Vertical keyboard intent (-1 up, 1 down, 0 released); absent means 0. */
  steerY?: -1 | 0 | 1;
  /** Current horizontal velocity in arena widths per second; absent means 0. */
  vx?: number;
  /** Current vertical velocity in arena heights per second; absent means 0. */
  vy?: number;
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
