/** Microcopy do hub de Experiências (design system). */
export type ExperienciasHubMessages = {
  experienciasHub: {
    kicker: string;
    title: string;
    subtitle: string;
    dailyNote: string;
    highlightsTitle: string;
    highlightBadge: string;
    historyTitle: string;
    historyScore: (score: number) => string;
    achievementsTitle: string;
    achievementsProgress: (unlocked: number, total: number) => string;
    achievementUnlocked: string;
    achievementLocked: string;
    balanceTitle: string;
    balanceOpen: string;
    play: string;
    best: (score: number) => string;
    noBest: string;
    filterLabel: string;
    allCategory: string;
    favoritesCategory: string;
    favoriteAdd: (title: string) => string;
    favoriteRemove: (title: string) => string;
    favoritesEmpty: string;
    emptyFilter: string;
  };
};
