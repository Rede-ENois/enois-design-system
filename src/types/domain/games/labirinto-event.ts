/** Eventos do motor do Labirinto para som, animação, números flutuantes e fim de partida. */
export type LabirintoEvent =
  | { type: "star"; points: number; col: number; row: number }
  | { type: "room"; points: number; room: number }
  | { type: "fall"; mistakes: number; col: number; row: number }
  | { type: "finish" };
