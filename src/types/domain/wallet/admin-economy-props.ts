import type { AdminEconomyRow } from "./admin-economy-row.js";
import type { AdminRpaCycle } from "./admin-rpa-cycle.js";
import type { AdminRpaDomainBudget } from "./admin-rpa-domain-budget.js";

export type AdminEconomyProps = {
  status: AdminEconomyRow[];
  /** Parâmetros do RPA: orçamento do ciclo e título base. */
  rpaBudgetLabel: string;
  rpaBaseTitleLabel: string;
  /** O ciclo calculado mais recente; `null` quando nenhum ciclo foi calculado ainda. */
  currentCycle: AdminRpaCycle | null;
  domainBudgets: AdminRpaDomainBudget[];
  loading?: boolean;
  error?: boolean;
  onRetry?: () => void;
  className?: string;
};
