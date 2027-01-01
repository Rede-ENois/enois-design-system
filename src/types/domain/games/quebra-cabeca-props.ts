import type { QuebraCabecaLossState } from "./quebra-cabeca-loss-state.js";
import type { QuebraCabecaRewardStatus } from "./quebra-cabeca-reward-status.js";
import type { QuebraCabecaRunResult } from "./quebra-cabeca-run-result.js";

/** Props da view do Quebra-cabeça; todo texto vem de useMessages().quebraCabeca. */
export type QuebraCabecaProps = {
  loading: boolean;
  loadError: boolean;
  onRetryLoad: () => void;
  goal: number;
  rewardLabel: string;
  lossPerMistakeLabel: string;
  bestScore: number;
  soundEnabled: boolean;
  reward: QuebraCabecaRewardStatus;
  recordBonusLabel?: string | null;
  loss: QuebraCabecaLossState;
  loginHref: string;
  backHref?: string;
  onToggleSound: () => void;
  onRunStarted: () => void | Promise<void>;
  onRunFinished: (result: QuebraCabecaRunResult) => void;
  onRetryReward: () => void;
};
