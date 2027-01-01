import type { GatosFinishReason } from "./gatos-finish-reason.js";

export type GatosRunResult = {
  score: number;
  lines: number;
  pieces: number;
  mistakes: number;
  bestCombo: number;
  durationMs: number;
  finishReason: GatosFinishReason;
};
