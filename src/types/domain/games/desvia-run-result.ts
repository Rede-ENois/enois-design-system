/** Resumo de uma partida do Desvia enviado ao contrato de faíscas (mistakes = batidas). */
export type DesviaRunResult = {
  score: number;
  stars: number;
  nearMisses: number;
  mistakes: number;
  durationMs: number;
};
