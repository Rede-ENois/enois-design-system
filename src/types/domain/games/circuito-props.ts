import type { CircuitoLossState } from "./circuito-loss-state.js";
import type { CircuitoRewardStatus } from "./circuito-reward-status.js";
import type { CircuitoRunResult } from "./circuito-run-result.js";

/** Props da view do Circuito; todo texto vem de useMessages().circuito. */
export type CircuitoProps = {
  loading: boolean;
  loadError: boolean;
  onRetryLoad: () => void;
  goal: number;
  rewardLabel: string;
  lossPerMistakeLabel: string;
  bestScore: number;
  soundEnabled: boolean;
  reward: CircuitoRewardStatus;
  recordBonusLabel?: string | null;
  loss: CircuitoLossState;
  loginHref: string;
  backHref?: string;
  onToggleSound: () => void;
  onRunStarted: () => void | Promise<void>;
  onRunFinished: (result: CircuitoRunResult) => void;
  onRetryReward: () => void;
};
