/** O que a pessoa precisa saber sobre a taxa de um envio ANTES de confirmar. */
export type WalletTransferFee = {
  amountLabel: string;
  feeLabel: string;
  totalLabel: string;
  receivedLabel: string;
  exempt: boolean;
  exemptReason: string | null;
  /** Quanto da franquia mensal ainda sobra (só quando a taxa está em vigor). */
  franchiseLeftLabel: string | null;
};
