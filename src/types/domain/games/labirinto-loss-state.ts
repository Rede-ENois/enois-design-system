/** Resultado da devolução de faíscas ao cofre pelas quedas do Labirinto. */
export type LabirintoLossState =
  | { status: "idle" }
  | { status: "pending" }
  | { status: "charged"; amountLabel: string }
  | { status: "empty" }
  | { status: "waived" }
  | { status: "error" };
