/** Microcopy da Taverna Idle (design system); o app pode sobrescrever via EnoisProvider. */
export type TavernaMessages = {
  taverna: {
    kicker: string;
    title: string;
    subtitle: string;
    loading: string;
    loadError: string;
    retry: string;
    soundOn: string;
    soundOff: string;
    backToHub: string;
    wallet: string;
    sceneLabel: string;
    coinsLabel: string;
    reputationLabel: string;
    ratePerHour: (rate: number) => string;
    offlineCapNotice: string;
    offlineCapActive: string;
    improvementsTitle: string;
    improvementsHint: string;
    improvementLevel: (level: number, max: number) => string;
    improvementProduction: (rate: number) => string;
    improvementCost: (cost: number) => string;
    improveButton: string;
    improving: string;
    improvementMax: string;
    improvements: Record<"mesas" | "cozinha" | "adega", { name: string; description: string }>;
    employeesTitle: string;
    employeesHint: string;
    hireButton: (cost: number) => string;
    hiring: string;
    hired: string;
    locked: string;
    requires: (name: string, level: number) => string;
    productionBonus: (percent: number) => string;
    reputationBonus: (perHour: number) => string;
    employees: Record<"criado" | "cozinheira" | "bardo", { name: string; description: string }>;
    recipesTitle: string;
    recipesHint: string;
    recipeUnlocked: string;
    recipeLocked: (level: number) => string;
    recipeBonus: (percent: number) => string;
    recipes: Record<
      "sopa_raizes" | "ensopado_viajante" | "assado_casa",
      { name: string; description: string }
    >;
    objectivesTitle: string;
    objectivesHint: string;
    objectiveProgress: (current: number, target: number) => string;
    objectiveReward: (amountMf: number) => string;
    claimButton: (amountMf: number) => string;
    claiming: string;
    claimed: string;
    objectiveDone: string;
    objectives: Record<"melhorias" | "moedas" | "reputacao", { name: string; description: string }>;
    faiscas: (amountMf: number) => string;
    rewardClaimed: (amountMf: number) => string;
    credits: string;
    progressLabel: (name: string) => string;
  };
};
