import { CalendarCheck, CalendarClock, Layers, Receipt } from "lucide-react";

import { cn } from "../../lib/utils.js";
import { useMessages } from "../../messages/messages-context.js";
import type { EconomySummaryProps } from "../../types/domain/wallet/economy-summary-props.js";
import { Button } from "../../ui/button.js";
import { Skeleton } from "../../ui/skeleton.js";

/**
 * Como a pessoa recebe faísca pelo sistema: a renda básica diária (todo mundo, todos os dias) e
 * o total que os títulos de contribuição (RPA) já pagaram. Não é ranking nem placar: são valores
 * da própria pessoa, com o crédito de hoje e o que cada uma significa.
 *
 * A tela monta os rótulos já formatados (o DS não sabe de milésimos nem de cotação).
 */
export function EconomySummaryCard({
  summary,
  loading = false,
  error = false,
  onRetry,
  className,
}: EconomySummaryProps) {
  const messages = useMessages().economy;
  const shell = cn(
    "rounded-2xl border border-border-soft bg-surface-card p-5 shadow-soft",
    className,
  );

  if (loading) {
    return (
      <section role="status" aria-label={messages.summaryTitle} className={cn(shell, "space-y-4")}>
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-6 w-40" />
      </section>
    );
  }

  if (error || !summary) {
    return (
      <section role="alert" className={cn(shell, "flex flex-wrap items-center gap-3")}>
        <p className="min-w-0 flex-1 text-sm text-text-subtle">{messages.loadError}</p>

        {onRetry && (
          <Button variant="outline" size="sm" className="rounded-full" onClick={onRetry}>
            {messages.retry}
          </Button>
        )}
      </section>
    );
  }

  return (
    <section className={cn(shell, "space-y-4")} aria-label={messages.summaryTitle}>
      <h2 className="flex items-center gap-2 text-sm font-medium text-text-subtle">
        <span className="grid h-7 w-7 place-items-center rounded-full bg-primary-soft text-primary">
          <Receipt aria-hidden className="h-4 w-4" />
        </span>

        <>{messages.summaryTitle}</>
      </h2>

      <div className="space-y-1">
        <p className="text-xs font-medium uppercase tracking-widest text-text-subtle">
          {messages.rbuLabel}
        </p>

        <p className="text-xl font-semibold tabular-nums text-text-strong">
          {summary.rbuDailyLabel ?? "—"}
        </p>

        <p className="flex items-center gap-1.5 text-xs text-text-subtle">
          {summary.rbuTodayReceived ? (
            <CalendarCheck aria-hidden className="h-3.5 w-3.5 text-growth" />
          ) : (
            <CalendarClock aria-hidden className="h-3.5 w-3.5" />
          )}

          <span>{summary.rbuTodayReceived ? messages.rbuToday : messages.rbuPending}</span>
        </p>

        <p className="text-xs leading-relaxed text-text-subtle">{summary.rbuNotice}</p>
      </div>

      <div className="space-y-1 border-t border-border-soft pt-3">
        <p className="text-xs font-medium uppercase tracking-widest text-text-subtle">
          {messages.rpaLabel}
        </p>

        <p className="flex items-center gap-2 text-xl font-semibold tabular-nums text-text-strong">
          <Layers aria-hidden className="h-4 w-4 text-text-subtle" />

          <>{summary.rpaTotalLabel}</>
        </p>

        <p className="text-xs leading-relaxed text-text-subtle">
          {summary.rpaNotice || messages.rpaEmpty}
        </p>
      </div>
    </section>
  );
}
