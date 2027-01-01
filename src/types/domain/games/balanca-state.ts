import type { BalancaFinishReason } from "./balanca-finish-reason.js";
import type { BalancaWeight } from "./balanca-weight.js";

/** Estado completo da Balança: apoio, pesos caindo/estabilizados, erros e placar. */
export type BalancaState = {
  status: "idle" | "playing" | "finished";
  fulcrum: number;
  weights: BalancaWeight[];
  nextWeightId: number;
  nextSpawnAt: number;
  settled: number;
  mistakes: number;
  bonusScore: number;
  score: number;
  startedAt: number;
  finishedAt: number;
  finishReason: BalancaFinishReason | null;
  lastTickAt: number;
};
