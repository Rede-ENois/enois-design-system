import type { EconomyReward } from "./economy-reward.js";

export type EconomyRewardsProps = {
  rewards?: EconomyReward[];
  loading?: boolean;
  error?: boolean;
  onRetry?: () => void;
  limit?: number;
  className?: string;
};
