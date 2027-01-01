/** Resumo de uma partida do Pula enviado ao contrato de faíscas (mistakes = tropeços). */
export type PulaRunResult = {
  score: number;
  coins: number;
  mistakes: number;
  durationMs: number;
};
