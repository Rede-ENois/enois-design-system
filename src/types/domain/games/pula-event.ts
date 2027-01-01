/** Eventos do motor do Pula para som, animação, números flutuantes e fim de partida. */
export type PulaEvent =
  | { type: "jump" }
  | { type: "hit"; mistakes: number; x: number; y: number }
  | { type: "coin"; points: number; x: number; y: number }
  | { type: "finish" };
