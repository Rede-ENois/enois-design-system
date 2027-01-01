import type { TracoLossState } from "./traco-loss-state.js";
import type { TracoRewardStatus } from "./traco-reward-status.js";
import type { TracoRunResult } from "./traco-run-result.js";

/** Props da view do Traço; todo texto vem de useMessages().traco. */
export type TracoProps = {
  loading: boolean;
  loadError: boolean;
  onRetryLoad: () => void;
  goal: number;
  rewardLabel: string;
  lossPerMistakeLabel: string;
  bestScore: number;
  soundEnabled: boolean;
  reward: TracoRewardStatus;
  recordBonusLabel?: string | null;
  loss: TracoLossState;
  loginHref: string;
  backHref?: string;
  onToggleSound: () => void;
  onRunStarted: () => void | Promise<void>;
  onRunFinished: (result: TracoRunResult) => void;
  onRetryReward: () => void;
};
