import type { EconomyRewardKind } from "./economy-reward-kind.js";

/**
 * Um recebimento da economia, com o motivo de existir. `kind` separa a renda básica (todo mundo,
 * todos os dias) dos títulos do RPA (contribuição avaliada, com justificativa).
 */
export type EconomyReward = {
  kind: EconomyRewardKind;
  title: string;
  /** O motivo registrado pelo sistema (por que o crédito aconteceu). */
  reason: string;
  amountLabel: string;
  dateLabel: string;
};
