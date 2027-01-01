/** Resumo de uma partida da Balança enviado ao contrato de faíscas (mistakes = desequilíbrios). */
export type BalancaRunResult = {
  score: number;
  settled: number;
  mistakes: number;
  durationMs: number;
};
