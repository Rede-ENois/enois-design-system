import { cn } from "../../lib/utils.js";
import { useMessages } from "../../messages/messages-context.js";
import type { EconomyTitle } from "../../types/domain/wallet/economy-title.js";
import type { EconomyTitlesProps } from "../../types/domain/wallet/economy-titles-props.js";

/**
 * Títulos do RPA: cada contribuição avaliada com o motivo e o valor. Pago aparece em verde; recusado
 * fica neutro, com a justificativa no mesmo lugar, para a pessoa não precisar procurar.
 */
export function EconomyTitlesList({ titles = [], footnote, className }: EconomyTitlesProps) {
  const messages = useMessages().economy;

  if (titles.length === 0) {
    return null;
  }

  return (
    <section className={cn("surface-card space-y-3 p-5", className)}>
      <h2 className="text-sm font-semibold uppercase tracking-widest text-text-subtle">
        {messages.titlesTitle}
      </h2>

      <div className="space-y-3">
        <ul className="divide-y divide-border-soft">
          {titles.map((title) => (
            <EconomyTitleRow key={title.key} title={title} />
          ))}
        </ul>

        {footnote && <div className="text-xs leading-relaxed text-text-subtle">{footnote}</div>}
      </div>
    </section>
  );
}

function EconomyTitleRow({ title }: { title: EconomyTitle }) {
  return (
    <li className="flex items-start gap-3 py-3">
      <div className="min-w-0 flex-1">
        <div className="text-sm text-text-strong">{title.title}</div>

        <div className="text-xs text-text-subtle">{title.reason}</div>
      </div>

      <div
        className={cn(
          "shrink-0 text-sm font-semibold tabular-nums",
          title.tone === "growth" ? "text-growth" : "text-text-subtle",
        )}
      >
        {title.amountLabel}
      </div>
    </li>
  );
}
