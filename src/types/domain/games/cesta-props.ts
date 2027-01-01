import type { CestaLossState } from "./cesta-loss-state.js";
import type { CestaRewardStatus } from "./cesta-reward-status.js";
import type { CestaRunResult } from "./cesta-run-result.js";

/** Props da view do Cesta; todo texto vem de useMessages().cesta. */
export type CestaProps = {
  loading: boolean;
  loadError: boolean;
  onRetryLoad: () => void;
  goal: number;
  rewardLabel: string;
  lossPerMistakeLabel: string;
  bestScore: number;
  soundEnabled: boolean;
  reward: CestaRewardStatus;
  recordBonusLabel?: string | null;
  loss: CestaLossState;
  loginHref: string;
  backHref?: string;
  onToggleSound: () => void;
  onRunStarted: () => void | Promise<void>;
  onRunFinished: (result: CestaRunResult) => void;
  onRetryReward: () => void;
};
