/** Resultado da devolução de faíscas ao cofre pelos tropeços do Pula. */
export type PulaLossState =
  | { status: "idle" }
  | { status: "pending" }
  | { status: "charged"; amountLabel: string }
  | { status: "empty" }
  | { status: "waived" }
  | { status: "error" };
