/** Resumo de uma partida do Circuito enviado ao contrato de faíscas (mistakes = curtos). */
export type CircuitoRunResult = {
  score: number;
  boards: number;
  mistakes: number;
  durationMs: number;
};
