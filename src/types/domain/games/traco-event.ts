/** Eventos do motor do Traço para som, animação, números flutuantes e fim de partida. */
export type TracoEvent =
  | { type: "launch" }
  | { type: "room"; points: number; room: number; x: number; y: number }
  | { type: "miss"; mistakes: number }
  | { type: "finish" };
