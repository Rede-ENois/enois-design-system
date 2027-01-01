/** Resultado da devolução de faíscas ao cofre pelos erros do Eco. */
export type EcoLossState =
  | { status: "idle" }
  | { status: "pending" }
  | { status: "charged"; amountLabel: string }
  | { status: "empty" }
  | { status: "waived" }
  | { status: "error" };
