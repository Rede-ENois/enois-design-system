/** Eventos do motor do Empilha para som, partículas e números flutuantes. */
export type EmpilhaEvent =
  | { type: "place"; x: number; points: number; perfect: boolean; combo: number; score: number }
  | { type: "miss"; x: number; misses: number }
  | { type: "finish" };
