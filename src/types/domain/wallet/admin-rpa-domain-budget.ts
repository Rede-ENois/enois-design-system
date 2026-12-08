/** O orçamento de um ciclo do RPA, por domínio. */
export type AdminRpaDomainBudget = {
  domain: string;
  budgetLabel: string;
  spentLabel: string;
  /** O que sobrou do domínio (e volta para a tesouraria no fechamento). */
  unusedLabel: string;
};
