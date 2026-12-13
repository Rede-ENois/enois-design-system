/** Uma contestação anterior do histórico de um dos lados. */
export type DisputeSummary = {
  id: string;
  state: "OPEN" | "INVESTIGATING" | "UPHELD" | "REJECTED";
  stateLabel: string;
  amountLabel: string;
  reason: string;
  createdAtLabel: string;
};
