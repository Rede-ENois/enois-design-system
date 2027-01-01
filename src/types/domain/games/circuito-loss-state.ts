/** Resultado da devolução de faíscas ao cofre pelos curtos do Circuito. */
export type CircuitoLossState =
  | { status: "idle" }
  | { status: "pending" }
  | { status: "charged"; amountLabel: string }
  | { status: "empty" }
  | { status: "waived" }
  | { status: "error" };
