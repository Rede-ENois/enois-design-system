/** Eventos do motor do Circuito para som, animação, números flutuantes e fim de partida. */
export type CircuitoEvent =
  | { type: "lit"; points: number; board: number }
  | { type: "short"; mistakes: number }
  | { type: "finish" };
