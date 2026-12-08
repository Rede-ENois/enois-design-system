import { cn } from "../../lib/utils.js";
import { useMessages } from "../../messages/messages-context.js";
import type { AdminEconomyProps } from "../../types/domain/wallet/admin-economy-props.js";
import { Button } from "../../ui/button.js";
import { LoadingState } from "../../ui/loading-state.js";

/** O estado da economia no painel de administração: reservas, parâmetros e o ciclo do RPA. */
export function AdminEconomyPanel({
  status,
  rpaBudgetLabel,
  rpaBaseTitleLabel,
  currentCycle,
  domainBudgets,
  loading = false,
  error = false,
  onRetry,
  className,
}: AdminEconomyProps) {
  const messages = useMessages().adminEconomy;
  const shell = cn("rounded-2xl border border-border-soft bg-surface-card p-5", className);

  if (loading) return <LoadingState />;

  if (error) {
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

  const state = currentCycle?.state.toUpperCase() as keyof typeof messages.state | undefined;

  return (
    <section className={cn(shell, "space-y-5")} aria-label={messages.title}>
      <h2 className="text-sm font-semibold uppercase tracking-widest text-text-subtle">
        {messages.title}
      </h2>

      <dl className="grid gap-2 sm:grid-cols-2">
        {status.map((row) => (
          <div key={row.label} className="flex items-baseline justify-between gap-3 text-sm">
            <dt className="min-w-0 text-text-subtle">{row.label}</dt>

            <dd className="tabular-nums text-text-strong">{row.value}</dd>
          </div>
        ))}

        <div className="flex items-baseline justify-between gap-3 text-sm">
          <dt className="min-w-0 text-text-subtle">{messages.rpaLabel}</dt>

          <dd className="tabular-nums text-text-strong">
            {rpaBudgetLabel} · {rpaBaseTitleLabel}
          </dd>
        </div>

        <div className="flex items-baseline justify-between gap-3 text-sm">
          <dt className="min-w-0 text-text-subtle">{messages.rpaCycle}</dt>

          <dd className="tabular-nums text-text-strong">
            {currentCycle
              ? `${currentCycle.id} — ${state ? messages.state[state] : currentCycle.state}`
              : messages.rpaNoCycle}
          </dd>
        </div>
      </dl>

      {domainBudgets.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[28rem] text-left text-sm">
            <caption className="pb-2 text-left text-xs font-medium text-text-subtle">
              {messages.rpaDomains}
            </caption>

            <thead>
              <tr className="border-b border-border-soft text-xs text-text-subtle">
                <th scope="col" className="py-1.5 pr-3 font-medium">
                  {messages.domain}
                </th>

                <th scope="col" className="py-1.5 pr-3 text-right font-medium">
                  {messages.budget}
                </th>

                <th scope="col" className="py-1.5 pr-3 text-right font-medium">
                  {messages.spent}
                </th>

                <th scope="col" className="py-1.5 text-right font-medium">
                  {messages.unused}
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-border-soft">
              {domainBudgets.map((row) => (
                <tr key={row.domain}>
                  <td className="py-1.5 pr-3 text-text-strong">{row.domain}</td>

                  <td className="py-1.5 pr-3 text-right tabular-nums text-text-strong">
                    {row.budgetLabel}
                  </td>

                  <td className="py-1.5 pr-3 text-right tabular-nums text-text-strong">
                    {row.spentLabel}
                  </td>

                  <td className="py-1.5 text-right tabular-nums text-text-subtle">
                    {row.unusedLabel}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
