/** Resumo de uma partida terminada, usado para recorde local e para o pedido de faísca. */
export type NaMoscaRunResult = {
  score: number;
  hits: number;
  misses: number;
  escaped: number;
  stings: number;
  bestCombo: number;
  durationMs: number;
};
