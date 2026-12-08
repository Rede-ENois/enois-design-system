/**
 * O resumo da carteira da economia: saldo, o crédito diário do RBU (renda básica) e o total que
 * o RPA (recompensa por atividade) pagou. Tudo em faíscas já formatadas pela app — o DS não sabe
 * de milésimos nem de cotação.
 */
export type EconomySummary = {
  balanceLabel: string;
  /** Valor do crédito diário do RBU; `null` quando a política não está publicada. */
  rbuDailyLabel: string | null;
  rbuTodayReceived: boolean;
  rbuNotice: string;
  rpaTotalLabel: string;
  rpaNotice: string;
};
