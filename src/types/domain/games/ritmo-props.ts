import type { RitmoLossState } from "./ritmo-loss-state.js";
import type { RitmoRewardStatus } from "./ritmo-reward-status.js";
import type { RitmoRunResult } from "./ritmo-run-result.js";

export type RitmoProps = {
  loading: boolean;
  loadError: boolean;
  onRetryLoad: () => void;
  goal: number;
  rewardLabel: string;
  lossPerMistakeLabel: string;
  bestScore: number;
  soundEnabled: boolean;
  reward: RitmoRewardStatus;
  recordBonusLabel?: string | null;
  loss: RitmoLossState;
  loginHref: string;
  backHref?: string;
  onToggleSound: () => void;
  onRunStarted: () => void | Promise<void>;
  onRunFinished: (result: RitmoRunResult) => void;
  onRetryReward: () => void;
};
