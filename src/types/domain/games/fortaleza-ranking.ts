import type { FortalezaDificuldadeId } from "./fortaleza-dificuldade-id.js";
import type { FortalezaMapaId } from "./fortaleza-mapa-id.js";
import type { FortalezaRankingEntry } from "./fortaleza-ranking-entry.js";

/** Ranking de um mapa/dificuldade. */
export type FortalezaRanking = {
  mapa: FortalezaMapaId;
  dificuldade: FortalezaDificuldadeId;
  entries: FortalezaRankingEntry[];
};
