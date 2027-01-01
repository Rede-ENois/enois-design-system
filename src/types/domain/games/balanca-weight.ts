/** Peso que cai na tábua da Balança: posição x (-0,85 a 0,85), peso 1–3 e horários de queda. */
export type BalancaWeight = {
  id: number;
  x: number;
  weight: number;
  landAt: number;
  landedAt: number | null;
};
