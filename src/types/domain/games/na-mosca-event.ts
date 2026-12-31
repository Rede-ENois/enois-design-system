import type { NaMoscaFlyKind } from "./na-mosca-fly-kind.js";

/** Eventos emitidos pelo motor para a view tocar som e soltar partículas. */
export type NaMoscaEvent =
  | { type: "hit"; kind: "fly" | "gold"; x: number; y: number; points: number; combo: number }
  | { type: "sting"; x: number; y: number; points: number }
  | { type: "miss"; x: number; y: number }
  | { type: "escape"; kind: NaMoscaFlyKind; x: number; y: number }
  | { type: "finish" };
