export type RitmoLossState =
  | { status: "idle" }
  | { status: "pending" }
  | { status: "charged"; amountLabel: string }
  | { status: "empty" }
  | { status: "waived" }
  | { status: "error" };
