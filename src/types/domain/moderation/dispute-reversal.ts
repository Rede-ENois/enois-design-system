/** O que o "procede" faria hoje. */
export type DisputeReversal = {
  /** A devolução é possível agora (quem recebeu tem o valor). */
  possible: boolean;
  amountLabel: string;
  /** A reversão já foi feita: o botão "procede" não tem o que fazer. */
  frozen: boolean;
  receiverBalanceLabel: string;
  feeToReturnLabel?: string | null;
};
