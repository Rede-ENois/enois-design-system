import type { EconomySummary } from "./economy-summary.js";

export type EconomySummaryProps = {
  summary?: EconomySummary | null;
  loading?: boolean;
  error?: boolean;
  onRetry?: () => void;
  className?: string;
};
