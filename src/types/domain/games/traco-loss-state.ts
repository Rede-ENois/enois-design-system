/** Resultado da devolução de faíscas ao cofre pelas bolas perdidas do Traço. */
export type TracoLossState =
  | { status: "idle" }
  | { status: "pending" }
  | { status: "charged"; amountLabel: string }
  | { status: "empty" }
  | { status: "waived" }
  | { status: "error" };
