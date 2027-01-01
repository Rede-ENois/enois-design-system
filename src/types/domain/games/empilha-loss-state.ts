/** Resultado da devolução de faíscas ao cofre pelos blocos perdidos no Empilha. */
export type EmpilhaLossState =
  | { status: "idle" }
  | { status: "pending" }
  | { status: "charged"; amountLabel: string }
  | { status: "empty" }
  | { status: "waived" }
  | { status: "error" };
