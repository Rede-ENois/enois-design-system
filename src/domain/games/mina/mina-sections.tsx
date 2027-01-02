import { Check, Flame, Lock, Sparkles, Target, Users } from "lucide-react";

import { cn } from "../../../lib/utils.js";
import { useMessages } from "../../../messages/messages-context.js";
import type { MinaImprovementsProps } from "../../../types/domain/games/mina-improvements-props.js";
import type { MinaMilestonesProps } from "../../../types/domain/games/mina-milestones-props.js";
import { Button } from "../../../ui/button.js";

const ICONS = {
  picareta: Target,
  aprendiz: Users,
  duende: Sparkles,
  forja: Flame,
} as const;

/** Melhorias da mina: picareta, aprendiz, duende e forja de cristais. */
export function MinaImprovements({
  melhorias,
  minerio,
  cristais,
  pendingAction,
  onImprove,
  onSound,
}: MinaImprovementsProps) {
  const messages = useMessages().mina;
  const busy = pendingAction !== null;

  return (
    <section className="surface-card p-4 sm:p-5" aria-labelledby="mina-improvements-title">
      <h2 id="mina-improvements-title" className="flex items-center gap-1.5 text-base font-bold">
        <Target className="h-4 w-4 text-primary" aria-hidden="true" />
        {messages.improvementsTitle}
      </h2>

      <p className="mt-0.5 text-xs text-text-subtle">{messages.improvementsHint}</p>

      <ul className="mt-3 grid gap-3 sm:grid-cols-2">
        {melhorias.map((melhoria) => {
          const Icon = ICONS[melhoria.id];
          const texto = messages.improvements[melhoria.id];
          const noMaximo = melhoria.nivel >= melhoria.nivelMax || melhoria.proximoCusto === null;
          const key = `melhorar:${melhoria.id}`;
          const pending = pendingAction === key;
          const custo = melhoria.proximoCusto;
          const podePagar =
            custo !== null && (melhoria.usaCristais ? cristais >= custo : minerio >= custo);
          const pode = !busy && melhoria.desbloqueada && !noMaximo && podePagar;

          return (
            <li
              key={melhoria.id}
              data-testid={`mina-melhoria-${melhoria.id}`}
              className={cn(
                "flex min-w-0 flex-col rounded-xl border p-3",
                melhoria.desbloqueada
                  ? "border-border/60 bg-muted/20"
                  : "border-border/50 bg-muted/10 opacity-80",
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="flex min-w-0 items-center gap-1.5 text-sm font-bold text-foreground">
                  <Icon className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />

                  <span className="truncate">{texto.name}</span>
                </span>

                <span className="shrink-0 rounded-full bg-card px-2 py-0.5 text-[10px] font-semibold text-text-subtle">
                  {messages.improvementLevel(melhoria.nivel, melhoria.nivelMax)}
                </span>
              </div>

              <p className="mt-1 text-xs text-text-subtle">{texto.description}</p>

              <p className="mt-2 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                {melhoria.producaoPorHora > 0
                  ? messages.improvementProduction(melhoria.producaoPorHora)
                  : texto.effect}
              </p>
              {!melhoria.desbloqueada ? (
                <p className="mt-1 flex items-center gap-1 text-[11px] text-text-subtle">
                  <Lock className="h-3 w-3" aria-hidden="true" />
                  {messages.improvementLocked(melhoria.requisitoProfundidade)}
                </p>
              ) : custo !== null ? (
                <p className="mt-1 text-[11px] text-text-subtle">
                  {melhoria.usaCristais ? messages.crystalCost(custo) : messages.oreCost(custo)}
                </p>
              ) : null}

              <Button
                type="button"
                size="sm"
                className="mt-3 w-full"
                data-testid={`mina-melhorar-${melhoria.id}`}
                disabled={!pode}
                onClick={() => {
                  onSound("upgrade");
                  onImprove(melhoria.id);
                }}
              >
                {pending
                  ? messages.improving
                  : !melhoria.desbloqueada
                    ? messages.locked
                    : noMaximo
                      ? messages.improvementMax
                      : messages.improveButton}
              </Button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Marcos de profundidade: recompensas em Faíscas pelo orçamento oficial. */
export function MinaMilestones({ marcos, pendingAction, onClaim, onSound }: MinaMilestonesProps) {
  const messages = useMessages().mina;
  const busy = pendingAction !== null;

  return (
    <section className="surface-card p-4 sm:p-5" aria-labelledby="mina-milestones-title">
      <h2 id="mina-milestones-title" className="flex items-center gap-1.5 text-base font-bold">
        <Sparkles className="h-4 w-4 text-amber-500" aria-hidden="true" />
        {messages.milestonesTitle}
      </h2>

      <p className="mt-0.5 text-xs text-text-subtle">{messages.milestonesHint}</p>

      <ul className="mt-3 space-y-2">
        {marcos.map((marco) => {
          const key = `resgatar:${marco.id}`;
          const pending = pendingAction === key;
          const pode = !busy && marco.alcancado && !marco.resgatado;
          return (
            <li
              key={marco.id}
              data-testid={`mina-marco-${marco.id}`}
              className={cn(
                "flex flex-wrap items-center gap-3 rounded-xl border p-3",
                marco.resgatado
                  ? "border-emerald-500/40 bg-emerald-500/10"
                  : "border-border/60 bg-muted/20",
              )}
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold text-foreground">
                    {messages.milestoneDepth(marco.profundidade)}
                  </span>

                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
                      marco.alcancado
                        ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                        : "bg-muted text-text-subtle",
                    )}
                  >
                    {marco.alcancado ? messages.milestoneReached : messages.milestoneLocked}
                  </span>
                  {marco.resgatado ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                  ) : null}
                </div>

                <p className="mt-0.5 text-xs text-text-subtle">
                  {messages.milestoneReward(marco.recompensaMf)}
                </p>
              </div>

              <Button
                type="button"
                size="sm"
                className="shrink-0"
                data-testid={`mina-resgatar-${marco.id}`}
                disabled={!pode}
                onClick={() => {
                  onSound("claim");
                  onClaim(marco.id);
                }}
              >
                {marco.resgatado
                  ? messages.claimed
                  : pending
                    ? messages.claiming
                    : messages.claimButton(marco.recompensaMf)}
              </Button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
