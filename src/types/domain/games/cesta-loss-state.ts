/** Resultado da devolução de faíscas ao cofre pelas bolas perdidas do Cesta. */
export type CestaLossState =
  | { status: "idle" }
  | { status: "pending" }
  | { status: "charged"; amountLabel: string }
  | { status: "empty" }
  | { status: "waived" }
  | { status: "error" };
