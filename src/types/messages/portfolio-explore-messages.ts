/** A vitrine no Explorar: título, atalho para a própria e texto de cada card. */
export type PortfolioExploreMessages = {
  portfolioExplore: {
    title: string;
    description: string;
    mine: string;
    mineHeadline: string;
    open: string;
    editor: string;
    loading: string;
    /** Botão que compartilha a própria vitrine. */
    share: string;
    /** A data de publicação de uma vitrine; `date` já vem formatada. */
    publishedOn: (date: string) => string;
    /** O resultado da última tentativa de compartilhar. */
    shareStatus: {
      idle: string;
      copied: string;
      shared: string;
      error: string;
    };
  };
};
