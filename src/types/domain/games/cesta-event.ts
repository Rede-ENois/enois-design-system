/** Eventos do motor do Cesta para som, animação, números flutuantes e fim de partida. */
export type CestaEvent =
  | { type: "shoot" }
  | { type: "rim" }
  | { type: "basket"; points: number; swish: boolean; x: number; y: number }
  | { type: "miss"; mistakes: number }
  | { type: "finish" };
