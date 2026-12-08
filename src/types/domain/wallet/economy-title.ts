/**
 * Um título do RPA na carteira: a contribuição avaliada (paga ou recusada) com o motivo registrado.
 * `tone` diz se o valor credita a carteira (`growth`) ou ficou sem crédito (`subtle`).
 */
export type EconomyTitle = {
  key: string;
  title: string;
  /** O motivo registrado pelo sistema (por que pagou ou por que recusou). */
  reason: string;
  amountLabel: string;
  tone: "growth" | "subtle";
};
