import type { QuebraCabecaSize } from "./quebra-cabeca-size.js";

/** Eventos do motor do Quebra-cabeça para som, animação, números flutuantes e fim de partida. */
export type QuebraCabecaEvent =
  | { type: "slide"; tile: number }
  | { type: "solve"; points: number; boards: number; size: QuebraCabecaSize }
  | { type: "fail"; mistakes: number }
  | { type: "finish" };
