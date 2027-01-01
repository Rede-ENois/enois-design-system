export type ParesEvent =
  | { type: "flip"; index: number }
  | { type: "match"; indexes: number[]; points: number; combo: number }
  | { type: "mismatch"; indexes: number[]; mistakes: number }
  | { type: "finish" };
