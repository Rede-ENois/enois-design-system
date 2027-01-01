import type { BalancaLossState } from "./balanca-loss-state.js";
import type { BalancaRewardStatus } from "./balanca-reward-status.js";
import type { BalancaRunResult } from "./balanca-run-result.js";

/** Props da view da Balança; todo texto vem de useMessages().balanca. */
export type BalancaProps = {
  loading: boolean;
  loadError: boolean;
  onRetryLoad: () => void;
  goal: number;
  rewardLabel: string;
  lossPerMistakeLabel: string;
  bestScore: number;
  soundEnabled: boolean;
  reward: BalancaRewardStatus;
  recordBonusLabel?: string | null;
  loss: BalancaLossState;
  loginHref: string;
  backHref?: string;
  onToggleSound: () => void;
  onRunStarted: () => void | Promise<void>;
  onRunFinished: (result: BalancaRunResult) => void;
  onRetryReward: () => void;
};
