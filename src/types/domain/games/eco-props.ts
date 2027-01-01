import type { EcoLossState } from "./eco-loss-state.js";
import type { EcoRewardStatus } from "./eco-reward-status.js";
import type { EcoRunResult } from "./eco-run-result.js";

/** Props da view do Eco; todo texto vem de useMessages().eco. */
export type EcoProps = {
  loading: boolean;
  loadError: boolean;
  onRetryLoad: () => void;
  goal: number;
  rewardLabel: string;
  lossPerMistakeLabel: string;
  bestScore: number;
  soundEnabled: boolean;
  reward: EcoRewardStatus;
  recordBonusLabel?: string | null;
  loss: EcoLossState;
  loginHref: string;
  backHref?: string;
  onToggleSound: () => void;
  onRunStarted: () => void | Promise<void>;
  onRunFinished: (result: EcoRunResult) => void;
  onRetryReward: () => void;
};
