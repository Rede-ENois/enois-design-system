/** Resumo de uma partida do Eco enviado ao contrato de faíscas. */
export type EcoRunResult = {
  score: number;
  completedLevels: number;
  mistakes: number;
  correctPresses: number;
  durationMs: number;
};
