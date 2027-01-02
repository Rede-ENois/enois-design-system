import { BookOpen, FileText, Info, ShieldAlert, ShieldCheck, Sparkles } from "lucide-react";

import { cn } from "../../../lib/utils.js";
import { useMessages } from "../../../messages/messages-context.js";
import type { ExperienciasFichaProps } from "../../../types/domain/games/experiencias-ficha-props.js";

/** Ficha do jogo: como jogar/ganhar, recompensa, risco e créditos/licenças dos assets. */
export function ExperienciasFicha({
  title,
  category,
  howToPlay,
  rewardLabel,
  riskLabel,
  riskFree = false,
  credits,
}: ExperienciasFichaProps) {
  const messages = useMessages().experienciasFicha;

  return (
    <section
      className="surface-card mx-auto w-full max-w-2xl p-4 sm:p-6"
      aria-labelledby="experiencias-ficha-title"
      data-testid="experiencias-ficha"
    >
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-primary">
            <Info className="h-3.5 w-3.5" aria-hidden="true" />
            {messages.title}
          </p>

          <p id="experiencias-ficha-title" className="mt-1 text-xl font-black text-foreground">
            {title}
          </p>
        </div>

        <span className="rounded-full border border-border/60 bg-muted/40 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          {category}
        </span>
      </header>

      <div className="mt-4 space-y-1.5">
        <h3 className="flex items-center gap-1.5 text-sm font-bold text-foreground">
          <BookOpen className="h-4 w-4 text-primary" aria-hidden="true" />
          {messages.howToPlayTitle}
        </h3>

        <p className="text-sm text-muted-foreground">{howToPlay}</p>
      </div>

      {rewardLabel || riskLabel ? (
        <dl className="mt-4 grid gap-2 sm:grid-cols-2">
          {rewardLabel ? (
            <div
              className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3"
              data-testid="experiencias-ficha-reward"
            >
              <dt className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                {messages.rewardTitle}
              </dt>

              <dd className="mt-1 text-sm font-semibold text-foreground">{rewardLabel}</dd>
            </div>
          ) : null}

          {riskLabel ? (
            <div
              className={cn(
                "rounded-xl border p-3",
                riskFree
                  ? "border-emerald-500/30 bg-emerald-500/10"
                  : "border-rose-500/30 bg-rose-500/10",
              )}
              data-testid="experiencias-ficha-risk"
            >
              <dt
                className={cn(
                  "flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider",
                  riskFree
                    ? "text-emerald-700 dark:text-emerald-300"
                    : "text-rose-700 dark:text-rose-300",
                )}
              >
                {riskFree ? (
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {messages.riskTitle}
              </dt>

              <dd className="mt-1 text-sm font-semibold text-foreground">{riskLabel}</dd>
            </div>
          ) : null}
        </dl>
      ) : null}

      {credits.length > 0 ? (
        <div
          className="mt-4 border-t border-border/60 pt-4"
          data-testid="experiencias-ficha-credits"
        >
          <h3 className="flex items-center gap-1.5 text-sm font-bold text-foreground">
            <FileText className="h-4 w-4 text-primary" aria-hidden="true" />
            {messages.creditsTitle}
          </h3>

          <ul className="mt-2 space-y-3">
            {credits.map((credit, index) => (
              <li
                key={`${credit.name}-${index}`}
                className="rounded-xl border border-border/60 bg-muted/20 p-3 text-xs"
              >
                <p className="text-sm font-bold text-foreground">{credit.name}</p>

                <dl className="mt-1 grid gap-1 sm:grid-cols-2">
                  <div>
                    <dt className="inline text-muted-foreground">{messages.authorLabel}: </dt>

                    <dd className="inline font-medium text-foreground">{credit.author}</dd>
                  </div>

                  <div>
                    <dt className="inline text-muted-foreground">{messages.licenseLabel}: </dt>

                    <dd className="inline font-medium text-foreground">{credit.license}</dd>
                  </div>

                  {credit.url ? (
                    <div className="sm:col-span-2">
                      <dt className="inline text-muted-foreground">{messages.urlLabel}: </dt>

                      <dd className="inline break-all font-medium text-foreground">{credit.url}</dd>
                    </div>
                  ) : null}

                  <div className="sm:col-span-2">
                    <dt className="inline text-muted-foreground">{messages.resourcesLabel}: </dt>

                    <dd className="inline text-muted-foreground">{credit.resources}</dd>
                  </div>
                </dl>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
