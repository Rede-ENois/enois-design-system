import type { LabirintoLossState } from "./labirinto-loss-state.js";
import type { LabirintoRewardStatus } from "./labirinto-reward-status.js";
import type { LabirintoRunResult } from "./labirinto-run-result.js";

/** Props da view do Labirinto; todo texto vem de useMessages().labirinto. */
export type LabirintoProps = {
  loading: boolean;
  loadError: boolean;
  onRetryLoad: () => void;
  goal: number;
  rewardLabel: string;
  lossPerMistakeLabel: string;
  bestScore: number;
  soundEnabled: boolean;
  reward: LabirintoRewardStatus;
  recordBonusLabel?: string | null;
  loss: LabirintoLossState;
  loginHref: string;
  backHref?: string;
  onToggleSound: () => void;
  onRunStarted: () => void | Promise<void>;
  onRunFinished: (result: LabirintoRunResult) => void;
  onRetryReward: () => void;
};
