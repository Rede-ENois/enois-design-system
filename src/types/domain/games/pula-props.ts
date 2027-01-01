import type { PulaLossState } from "./pula-loss-state.js";
import type { PulaRewardStatus } from "./pula-reward-status.js";
import type { PulaRunResult } from "./pula-run-result.js";

/** Props da view do Pula; todo texto vem de useMessages().pula. */
export type PulaProps = {
  loading: boolean;
  loadError: boolean;
  onRetryLoad: () => void;
  goal: number;
  rewardLabel: string;
  lossPerMistakeLabel: string;
  bestScore: number;
  soundEnabled: boolean;
  reward: PulaRewardStatus;
  recordBonusLabel?: string | null;
  loss: PulaLossState;
  loginHref: string;
  backHref?: string;
  onToggleSound: () => void;
  onRunStarted: () => void | Promise<void>;
  onRunFinished: (result: PulaRunResult) => void;
  onRetryReward: () => void;
};
