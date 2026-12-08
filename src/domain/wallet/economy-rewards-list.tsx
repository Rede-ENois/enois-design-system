import { useState } from "react";

import { CalendarCheck, Layers } from "lucide-react";

import { cn } from "../../lib/utils.js";
import { useMessages } from "../../messages/messages-context.js";
import type { EconomyReward } from "../../types/domain/wallet/economy-reward.js";
import type { EconomyRewardsProps } from "../../types/domain/wallet/economy-rewards-props.js";
import { Button } from "../../ui/button.js";
import { EmptyState } from "../../ui/empty-state.js";
import { LoadingState } from "../../ui/loading-state.js";

const DEFAULT_LIMIT = 8;

const ICON = {
  rbu: CalendarCheck,
  rpa: Layers,
} as const;

/**
 * Prestação de contas dos recebimentos: cada crédito com o valor, o tipo e o MOTIVO registrado
 * pelo sistema. Nada de ranking; a lista mostra mais se a pessoa quiser ver.
 */
export function EconomyRewardsList({
  rewards,
  loading = false,
  error = false,
  onRetry,
  limit = DEFAULT_LIMIT,
  className,
}: EconomyRewardsProps) {
  const messages = useMessages().economy;
  const [showAll, setShowAll] = useState(false);
  const shell = cn("rounded-2xl border border-border-soft bg-surface-card", className);

  if (loading) {
    return <LoadingState />;
  }

  if (error) {
    return (
      <section role="alert" className={cn(shell, "flex flex-wrap items-center gap-3 p-5")}>
        <p className="min-w-0 flex-1 text-sm text-text-subtle">{messages.loadError}</p>

        {onRetry && (
          <Button variant="outline" size="sm" className="rounded-full" onClick={onRetry}>
            {messages.retry}
          </Button>
        )}
      </section>
    );
  }

  const all: EconomyReward[] = rewards ?? [];
  if (all.length === 0) {
    return (
      <section className={shell}>
        <EmptyState title={messages.rewardsEmpty} description={messages.rewardsHint} />
      </section>
    );
  }

  const visible = showAll ? all : all.slice(0, Math.max(1, limit));
  const hidden = all.length - visible.length;

  return (
    <section className={cn(shell, "overflow-hidden")} aria-label={messages.rewardsTitle}>
      <h2 className="border-b border-border-soft px-5 py-3 text-sm font-medium text-text-subtle">
        {messages.rewardsTitle}
      </h2>

      <ul className="divide-y divide-border-soft">
        {visible.map((reward, index) => {
          const Icon = ICON[reward.kind];
          return (
            <li key={`${reward.kind}-${index}`} className="flex items-start gap-3 p-4">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-surface-2 text-text-subtle">
                <Icon aria-hidden className="h-4 w-4" />
              </span>

              <div className="min-w-0 flex-1 space-y-0.5">
                <p className="text-sm font-medium text-text-strong">{reward.title}</p>

                <p className="text-xs text-text-subtle">
                  <>{messages.kind[reward.kind]}</> · {reward.dateLabel}
                </p>

                <p className="text-xs leading-relaxed text-text-subtle">
                  <span className="font-medium text-text-strong">{messages.reasonLabel}: </span>

                  {reward.reason}
                </p>
              </div>

              <span className="shrink-0 text-sm font-semibold tabular-nums text-growth">
                +{reward.amountLabel}
              </span>
            </li>
          );
        })}
      </ul>

      {hidden > 0 && (
        <div className="border-t border-border-soft p-3 text-center">
          <Button
            variant="ghost"
            size="sm"
            className="rounded-full"
            onClick={() => setShowAll(true)}
          >
            {messages.rewardsMore(hidden)}
          </Button>
        </div>
      )}
    </section>
  );
}
