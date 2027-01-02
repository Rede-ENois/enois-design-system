/** Microcopy da loja cosmética das experiências (design system); o app pode sobrescrever. */
export type ExperienciasLojaMessages = {
  experienciasLoja: {
    title: string;
    subtitle: string;
    loading: string;
    loadError: string;
    retry: string;
    empty: string;
    owned: string;
    ownedBadge: string;
    cosmeticTag: string;
    buy: (priceLabel: string) => string;
    buying: string;
    buyHint: string;
    wallet: string;
    errorLabel: string;
    successLabel: string;
  };
};
