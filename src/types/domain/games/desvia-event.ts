/** Eventos do motor do Desvia para som, animação, números flutuantes e fim de partida. */
export type DesviaEvent =
  | { type: "collect"; points: number; x: number; y: number }
  | { type: "nearMiss"; points: number; x: number; y: number }
  | { type: "hit"; mistakes: number; x: number; y: number }
  | { type: "finish" };
