/** Resultado da devolução de faíscas ao cofre pelos erros do Quebra-cabeça. */
export type QuebraCabecaLossState =
  | { status: "idle" }
  | { status: "pending" }
  | { status: "charged"; amountLabel: string }
  | { status: "empty" }
  | { status: "waived" }
  | { status: "error" };
