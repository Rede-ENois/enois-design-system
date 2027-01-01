/** Resumo de uma partida do Quebra-cabeça enviado ao contrato de faíscas (mistakes = quadros estourados). */
export type QuebraCabecaRunResult = {
  score: number;
  boards: number;
  mistakes: number;
  durationMs: number;
};
