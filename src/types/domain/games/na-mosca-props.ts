import type { NaMoscaRewardStatus } from "./na-mosca-reward-status.js";
import type { NaMoscaRunResult } from "./na-mosca-run-result.js";

/** Props da view do jogo: dados e callbacks; todo texto vem de useMessages().naMosca. */
export type NaMoscaProps = {
  loading: boolean;
  loadError: boolean;
  onRetryLoad: () => void;
  goal: number;
  rewardLabel: string;
  bestScore: number;
  soundEnabled: boolean;
  reward: NaMoscaRewardStatus;
  recordBonusLabel?: string | null;
  loginHref: string;
  backHref?: string;
  onToggleSound: () => void;
  onRunStarted: () => void | Promise<void>;
  onRunFinished: (result: NaMoscaRunResult) => void;
  onRetryReward: () => void;
};
