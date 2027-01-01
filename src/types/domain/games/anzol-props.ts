import type { AnzolLossState } from "./anzol-loss-state.js";
import type { AnzolRewardStatus } from "./anzol-reward-status.js";
import type { AnzolRunResult } from "./anzol-run-result.js";

/** Props da view do Anzol; todo texto vem de useMessages().anzol. */
export type AnzolProps = {
  loading: boolean;
  loadError: boolean;
  onRetryLoad: () => void;
  goal: number;
  rewardLabel: string;
  lossPerMistakeLabel: string;
  bestScore: number;
  soundEnabled: boolean;
  reward: AnzolRewardStatus;
  recordBonusLabel?: string | null;
  loss: AnzolLossState;
  loginHref: string;
  backHref?: string;
  onToggleSound: () => void;
  onRunStarted: () => void | Promise<void>;
  onRunFinished: (result: AnzolRunResult) => void;
  onRetryReward: () => void;
};
