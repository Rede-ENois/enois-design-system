/** Resumo de uma partida do Ritmo enviado ao contrato de faíscas (mistakes = erros). */
export type RitmoRunResult = {
  score: number;
  hits: number;
  perfects: number;
  mistakes: number;
  bestCombo: number;
  durationMs: number;
};
