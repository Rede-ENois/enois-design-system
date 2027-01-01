/** Microcopy do hub de Experiências (design system). */
export type ExperienciasHubMessages = {
  experienciasHub: {
    kicker: string;
    title: string;
    subtitle: string;
    dailyNote: string;
    highlightsTitle: string;
    highlightBadge: string;
    play: string;
    best: (score: number) => string;
    noBest: string;
  };
};
