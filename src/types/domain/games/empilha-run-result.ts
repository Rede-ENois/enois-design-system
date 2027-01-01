/** Resumo de uma partida do Empilha enviado ao contrato de faíscas. */
export type EmpilhaRunResult = {
  score: number;
  placed: number;
  perfects: number;
  mistakes: number;
  bestCombo: number;
  durationMs: number;
};
