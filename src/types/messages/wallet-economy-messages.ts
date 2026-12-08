export type WalletEconomyMessages = {
  economy: {
    summaryTitle: string;
    rbuLabel: string;
    rbuToday: string;
    rbuPending: string;
    rpaLabel: string;
    rpaEmpty: string;
    loadError: string;
    retry: string;
    rewardsTitle: string;
    rewardsEmpty: string;
    rewardsHint: string;
    rewardsMore: (hidden: number) => string;
    titlesTitle: string;
    kind: { rbu: string; rpa: string };
    reasonLabel: string;
  };
  transferFee: {
    title: string;
    amount: string;
    fee: string;
    total: string;
    received: string;
    exempt: string;
    franchiseLeft: (value: string) => string;
    loading: string;
    error: string;
  };
  adminEconomy: {
    title: string;
    retry: string;
    loadError: string;
    rpaLabel: string;
    rpaCycle: string;
    rpaNoCycle: string;
    rpaDomains: string;
    domain: string;
    budget: string;
    spent: string;
    unused: string;
    state: { OPEN: string; SETTLED: string; CLOSED: string };
  };
};
