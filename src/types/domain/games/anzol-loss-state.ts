/** Resultado da devolução de faíscas ao cofre pelos erros do Anzol. */
export type AnzolLossState =
  | { status: "idle" }
  | { status: "pending" }
  | { status: "charged"; amountLabel: string }
  | { status: "empty" }
  | { status: "waived" }
  | { status: "error" };
