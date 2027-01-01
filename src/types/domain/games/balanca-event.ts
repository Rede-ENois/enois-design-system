/** Eventos do motor da Balança para som, animação, números flutuantes e fim de partida. */
export type BalancaEvent =
  | { type: "spawn"; id: number; x: number; weight: number }
  | { type: "settle"; id: number; points: number; x: number; weight: number }
  | { type: "tip"; mistakes: number; torque: number }
  | { type: "finish" };
