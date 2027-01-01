/** Resumo de uma partida do Anzol enviado ao contrato de faíscas (mistakes = erros). */
export type AnzolRunResult = {
  score: number;
  caught: number;
  perfects: number;
  mistakes: number;
  bestCombo: number;
  durationMs: number;
};
