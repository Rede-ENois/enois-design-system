import type { DesviaLossState } from "./desvia-loss-state.js";
import type { DesviaRewardStatus } from "./desvia-reward-status.js";
import type { DesviaRunResult } from "./desvia-run-result.js";

/** Props da view do Desvia; todo texto vem de useMessages().desvia. */
export type DesviaProps = {
  loading: boolean;
  loadError: boolean;
  onRetryLoad: () => void;
  goal: number;
  rewardLabel: string;
  lossPerMistakeLabel: string;
  bestScore: number;
  soundEnabled: boolean;
  reward: DesviaRewardStatus;
  recordBonusLabel?: string | null;
  loss: DesviaLossState;
  loginHref: string;
  backHref?: string;
  onToggleSound: () => void;
  onRunStarted: () => void | Promise<void>;
  onRunFinished: (result: DesviaRunResult) => void;
  onRetryReward: () => void;
  /** Draws the physical hitbox circles over the ship and meteors (visual debugging). */
  debugHitboxes?: boolean;
};
