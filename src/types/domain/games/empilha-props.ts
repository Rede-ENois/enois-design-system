import type { EmpilhaLossState } from "./empilha-loss-state.js";
import type { EmpilhaRewardStatus } from "./empilha-reward-status.js";
import type { EmpilhaRunResult } from "./empilha-run-result.js";

/** Props da view do Empilha; todo texto vem de useMessages().empilha. */
export type EmpilhaProps = {
  loading: boolean;
  loadError: boolean;
  onRetryLoad: () => void;
  goal: number;
  rewardLabel: string;
  lossPerMistakeLabel: string;
  bestScore: number;
  soundEnabled: boolean;
  reward: EmpilhaRewardStatus;
  recordBonusLabel?: string | null;
  loss: EmpilhaLossState;
  loginHref: string;
  backHref?: string;
  onToggleSound: () => void;
  onRunStarted: () => void | Promise<void>;
  onRunFinished: (result: EmpilhaRunResult) => void;
  onRetryReward: () => void;
};
