import type { PescariaRankingEntry } from "./pescaria-ranking-entry.js";

/** Ranking público de coleção (top 20 por pontuação do livro). */
export type PescariaRanking = {
  entries: PescariaRankingEntry[];
};
