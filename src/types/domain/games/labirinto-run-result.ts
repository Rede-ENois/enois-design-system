/** Resumo de uma partida do Labirinto enviado ao contrato de faíscas (mistakes = quedas). */
export type LabirintoRunResult = {
  score: number;
  rooms: number;
  stars: number;
  mistakes: number;
  durationMs: number;
};
