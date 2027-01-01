/** Resultado da devolução de faíscas ao cofre pelas batidas do Desvia. */
export type DesviaLossState =
  | { status: "idle" }
  | { status: "pending" }
  | { status: "charged"; amountLabel: string }
  | { status: "empty" }
  | { status: "waived" }
  | { status: "error" };
