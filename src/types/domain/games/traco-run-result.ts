/** Resumo de uma partida do Traço enviado ao contrato de faíscas (mistakes = bolas perdidas). */
export type TracoRunResult = {
  score: number;
  rooms: number;
  mistakes: number;
  durationMs: number;
};
