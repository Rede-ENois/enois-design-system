import type { GatosLossState } from "./gatos-loss-state.js";
import type { GatosRewardStatus } from "./gatos-reward-status.js";
import type { GatosRunResult } from "./gatos-run-result.js";

export type GatosProps = {
  loading: boolean;
  loadError: boolean;
  onRetryLoad: () => void;
  goal: number;
  rewardLabel: string;
  lossPerMistakeLabel: string;
  bestScore: number;
  soundEnabled: boolean;
  reward: GatosRewardStatus;
  recordBonusLabel?: string | null;
  loss: GatosLossState;
  loginHref: string;
  backHref?: string;
  onToggleSound: () => void;
  onRunStarted: () => void | Promise<void>;
  onRunFinished: (result: GatosRunResult) => void;
  onRetryReward: () => void;
};
