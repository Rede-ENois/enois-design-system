import type { ParesLossState } from "./pares-loss-state.js";
import type { ParesRewardStatus } from "./pares-reward-status.js";
import type { ParesRunResult } from "./pares-run-result.js";

export type ParesProps = {
  loading: boolean;
  loadError: boolean;
  onRetryLoad: () => void;
  goal: number;
  rewardLabel: string;
  lossPerMistakeLabel: string;
  bestScore: number;
  soundEnabled: boolean;
  reward: ParesRewardStatus;
  recordBonusLabel?: string | null;
  loss: ParesLossState;
  loginHref: string;
  backHref?: string;
  onToggleSound: () => void;
  onRunStarted: () => void | Promise<void>;
  onRunFinished: (result: ParesRunResult) => void;
  onRetryReward: () => void;
};
