/** Resultado da devolução de faíscas ao cofre pelos desequilíbrios da Balança. */
export type BalancaLossState =
  | { status: "idle" }
  | { status: "pending" }
  | { status: "charged"; amountLabel: string }
  | { status: "empty" }
  | { status: "waived" }
  | { status: "error" };
