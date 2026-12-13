/** A transferência como está no ledger. */
export type DisputeTransfer = {
  refId: string;
  /** O que saiu da conta de quem mandou. */
  senderAmountLabel: string;
  /** O que entrou na conta de quem recebeu. */
  receiverAmountLabel: string;
  /** O recado da transferência, quando houver. */
  message?: string | null;
  /** A taxa paga, já formatada (nulo quando não houve taxa). */
  feeLabel?: string | null;
  feeExempt: boolean;
  feeReturned: boolean;
  /** A reversão já foi lançada no ledger. */
  alreadyReversed: boolean;
  originalAtLabel?: string | null;
};
