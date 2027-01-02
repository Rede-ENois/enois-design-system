import { Check, Loader2, RefreshCw, ShieldCheck, Sparkles } from "lucide-react";

import { cn } from "../../../lib/utils.js";
import { useMessages } from "../../../messages/messages-context.js";
import type { ExperienciasLojaProps } from "../../../types/domain/games/experiencias-loja-props.js";
import { AppLink } from "../../../ui/app-link.js";
import { Button } from "../../../ui/button.js";

/** Loja cosmética das experiências persistentes: catálogo, posse e compra na carteira oficial. */
export function ExperienciasLoja({
  loading,
  loadError,
  onRetryLoad,
  items,
  pendingItemId = null,
  actionError = null,
  actionMessage = null,
  walletHref,
  walletLabel,
  onBuy,
}: ExperienciasLojaProps) {
  const messages = useMessages().experienciasLoja;
  const busy = pendingItemId !== null;

  return (
    <section
      className="surface-card mx-auto mt-4 w-full max-w-3xl space-y-4 p-4 sm:p-5"
      aria-labelledby="experiencias-loja-title"
      data-testid="experiencias-loja"
    >
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-primary">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            {messages.cosmeticTag}
          </p>

          <h2
            id="experiencias-loja-title"
            className="mt-0.5 text-lg font-black tracking-tight text-foreground"
          >
            {messages.title}
          </h2>

          <p className="mt-1 max-w-xl text-xs text-text-subtle">{messages.subtitle}</p>
        </div>

        {walletHref ? (
          <AppLink
            href={walletHref}
            data-testid="experiencias-loja-wallet"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-800 dark:text-amber-200"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />

            <span>{messages.wallet}</span>
            {walletLabel ? (
              <span data-testid="experiencias-loja-wallet-label">{walletLabel}</span>
            ) : null}
          </AppLink>
        ) : null}
      </header>

      {actionError ? (
        <p
          role="alert"
          data-testid="experiencias-loja-error"
          className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-sm font-medium text-rose-700 dark:text-rose-300"
        >
          {actionError}
        </p>
      ) : null}

      {actionMessage ? (
        <p
          role="status"
          data-testid="experiencias-loja-success"
          className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-sm font-medium text-emerald-700 dark:text-emerald-300"
        >
          {actionMessage}
        </p>
      ) : null}

      {loading && items.length === 0 ? (
        <p className="flex items-center gap-2 text-sm text-text-subtle" role="status">
          <Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden="true" />
          {messages.loading}
        </p>
      ) : loadError && items.length === 0 ? (
        <div className="space-y-2" role="alert">
          <p className="text-sm text-text-subtle">{messages.loadError}</p>

          <Button type="button" variant="secondary" size="sm" onClick={onRetryLoad}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            {messages.retry}
          </Button>
        </div>
      ) : items.length === 0 ? (
        <p className="text-sm text-text-subtle">{messages.empty}</p>
      ) : (
        <>
          <ul className="grid gap-3 sm:grid-cols-2">
            {items.map((item) => {
              const pending = pendingItemId === item.id;
              return (
                <li
                  key={item.id}
                  data-testid={`experiencias-loja-item-${item.id}`}
                  className={cn(
                    "flex min-w-0 flex-col rounded-xl border p-3",
                    item.owned
                      ? "border-emerald-500/40 bg-emerald-500/10"
                      : "border-border/60 bg-muted/20",
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="min-w-0 text-sm font-bold text-foreground">{item.name}</h3>
                    {item.owned ? (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
                        <Check className="h-3 w-3" aria-hidden="true" />
                        {messages.ownedBadge}
                      </span>
                    ) : null}
                  </div>

                  <p className="mt-1 text-xs text-text-subtle">{item.description}</p>

                  <p className="mt-2 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                    {item.priceLabel}
                  </p>

                  <Button
                    type="button"
                    size="sm"
                    className="mt-3 w-full"
                    variant={item.owned ? "secondary" : "default"}
                    data-testid={`experiencias-loja-comprar-${item.id}`}
                    disabled={item.owned || busy}
                    onClick={() => onBuy(item.id)}
                  >
                    {item.owned
                      ? messages.owned
                      : pending
                        ? messages.buying
                        : messages.buy(item.priceLabel)}
                  </Button>
                </li>
              );
            })}
          </ul>

          <p className="flex items-start gap-1.5 text-[11px] text-text-subtle">
            <ShieldCheck
              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600"
              aria-hidden="true"
            />
            {messages.buyHint}
          </p>
        </>
      )}
    </section>
  );
}
