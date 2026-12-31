import type { ExperienciasRankingEntry } from "./experiencias-ranking-entry.js";

/** Painel de ranking de um jogo: dados e callbacks; texto vem de useMessages().experienciasRanking. */
export type ExperienciasRankingProps = {
  gameTitle: string;
  entries: ExperienciasRankingEntry[];
  loading: boolean;
  error: boolean;
  onRetry: () => void;
};
