/** Microcopy do painel de ranking das Experiências (design system). */
export type ExperienciasRankingMessages = {
  experienciasRanking: {
    title: (gameTitle: string) => string;
    subtitle: string;
    loading: string;
    error: string;
    retry: string;
    empty: string;
    points: (score: number) => string;
  };
};
