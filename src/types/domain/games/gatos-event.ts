import type { GatosFinishReason } from "./gatos-finish-reason.js";

export type GatosEvent =
  | { type: "move"; dx: number }
  | { type: "rotate" }
  | { type: "mirror" }
  | {
      type: "lock";
      cat: number;
      phrase: number;
      x: number;
      y: number;
      lines: number;
      points: number;
      combo: number;
    }
  | { type: "clear"; lines: number; rows: number[]; points: number; combo: number }
  | { type: "overflow"; cat: number; mistakes: number }
  | { type: "finish"; reason: GatosFinishReason };
