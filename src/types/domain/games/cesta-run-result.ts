/** Resumo de uma partida do Cesta enviado ao contrato de faíscas (mistakes = bolas perdidas). */
export type CestaRunResult = {
  score: number;
  baskets: number;
  swishes: number;
  mistakes: number;
  durationMs: number;
};
