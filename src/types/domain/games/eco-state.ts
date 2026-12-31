import type { EcoPad } from "./eco-pad.js";
import type { EcoPhase } from "./eco-phase.js";

/** Estado puro de uma partida do Eco: sequência, fase, vidas, nível e placar. */
export type EcoState = {
  status: "idle" | "playing" | "finished";
  phase: EcoPhase;
  sequence: EcoPad[];
  level: number;
  lives: number;
  score: number;
  completedLevels: number;
  mistakes: number;
  correctPresses: number;
  showIndex: number;
  nextShowAt: number;
  inputIndex: number;
  startedAt: number;
  finishedAt: number;
  lastTickAt: number;
};
