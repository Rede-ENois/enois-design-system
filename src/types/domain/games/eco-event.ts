import type { EcoPad } from "./eco-pad.js";

/** Eventos do motor do Eco para a view acender pads, tocar sons e mostrar feedback. */
export type EcoEvent =
  | { type: "show"; pad: EcoPad; index: number; level: number; durationMs: number }
  | { type: "turn"; level: number }
  | { type: "correct"; pad: EcoPad; index: number; progress: number; total: number; level: number }
  | { type: "wrong"; pad: EcoPad; lives: number; level: number }
  | { type: "level_complete"; level: number; points: number; score: number; completed: boolean }
  | { type: "finish" };
