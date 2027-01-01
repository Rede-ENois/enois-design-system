import type { AnzolEntity } from "./anzol-entity.js";
import type { AnzolSpecies } from "./anzol-species.js";

/** Estado puro do Anzol: entidade atual, placar, combo, erros e agenda do próximo spawn. */
export type AnzolState = {
  status: "idle" | "playing" | "finished";
  entity: AnzolEntity | null;
  nextEntityId: number;
  nextSpawnAt: number;
  spawnCount: number;
  lastSpecies: AnzolSpecies | null;
  score: number;
  combo: number;
  bestCombo: number;
  caught: number;
  perfects: number;
  misses: number;
  startedAt: number;
  finishedAt: number;
  lastTickAt: number;
};
