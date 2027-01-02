import { Boxes, Check, Flame, Lock, Sparkles, Star, Store, Users } from "lucide-react";

import {
  percentualObjetivo,
  podeContratar,
  podeMelhorar,
  podeResgatar,
  requisitoCumprido,
} from "../../../lib/games/taverna.js";
import { cn } from "../../../lib/utils.js";
import { useMessages } from "../../../messages/messages-context.js";
import type { TavernaEmployeesProps } from "../../../types/domain/games/taverna-employees-props.js";
import type { TavernaImprovementsProps } from "../../../types/domain/games/taverna-improvements-props.js";
import type { TavernaObjectivesProps } from "../../../types/domain/games/taverna-objectives-props.js";
import type { TavernaRecipesProps } from "../../../types/domain/games/taverna-recipes-props.js";
import { Button } from "../../../ui/button.js";

const MELHORIA_ICON = { mesas: Store, cozinha: Flame, adega: Boxes } as const;
const FUNCIONARIO_ICON = { criado: Users, cozinheira: Flame, bardo: Star } as const;

/** Melhorias da casa: mesas, cozinha e adega. */
export function TavernaImprovements({
  melhorias,
  moedas,
  pendingAction,
  onImprove,
  onSound,
}: TavernaImprovementsProps) {
  const messages = useMessages().taverna;
  const busy = pendingAction !== null;

  return (
    <section className="surface-card p-4 sm:p-5" aria-labelledby="taverna-improvements-title">
      <h2 id="taverna-improvements-title" className="flex items-center gap-1.5 text-base font-bold">
        <Store className="h-4 w-4 text-primary" aria-hidden="true" />
        {messages.improvementsTitle}
      </h2>

      <p className="mt-0.5 text-xs text-text-subtle">{messages.improvementsHint}</p>

      <ul className="mt-3 grid gap-3 sm:grid-cols-3">
        {melhorias.map((melhoria) => {
          const Icon = MELHORIA_ICON[melhoria.id];
          const texto = messages.improvements[melhoria.id];
          const noMaximo = melhoria.nivel >= melhoria.nivelMax || melhoria.proximoCusto === null;
          const key = `melhorar:${melhoria.id}`;
          const pending = pendingAction === key;
          const pode = !busy && !noMaximo && podeMelhorar(melhoria, moedas);
          const nivelPercent = Math.round((melhoria.nivel / Math.max(1, melhoria.nivelMax)) * 100);

          return (
            <li
              key={melhoria.id}
              data-testid={`taverna-melhoria-${melhoria.id}`}
              className="flex min-w-0 flex-col rounded-xl border border-border/60 bg-muted/20 p-3"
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

              <div
                role="progressbar"
                aria-label={messages.progressLabel(texto.name)}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={nivelPercent}
                className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted"
              >
                <div
                  className="h-full w-[var(--taverna-progress)] rounded-full bg-primary motion-safe:transition-[width] motion-safe:duration-500"
                  style={{
                    "--taverna-progress": `${Math.max(0, Math.min(100, nivelPercent))}%`,
                  }}
                />
              </div>

              <p className="mt-2 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                {messages.improvementProduction(melhoria.producaoPorHora)}
              </p>
              {melhoria.proximoCusto !== null ? (
                <p className="mt-0.5 text-[11px] text-text-subtle">
                  {messages.improvementCost(melhoria.proximoCusto)}
                </p>
              ) : null}

              <Button
                type="button"
                size="sm"
                className="mt-3 w-full"
                data-testid={`taverna-melhorar-${melhoria.id}`}
                disabled={!pode}
                onClick={() => {
                  onSound("upgrade");
                  onImprove(melhoria.id);
                }}
              >
                {pending
                  ? messages.improving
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

/** Funcionários: contratação única com requisitos e bônus próprios. */
export function TavernaEmployees({
  funcionarios,
  melhorias,
  moedas,
  pendingAction,
  onHire,
  onSound,
}: TavernaEmployeesProps) {
  const messages = useMessages().taverna;
  const busy = pendingAction !== null;

  return (
    <section className="surface-card p-4 sm:p-5" aria-labelledby="taverna-employees-title">
      <h2 id="taverna-employees-title" className="flex items-center gap-1.5 text-base font-bold">
        <Users className="h-4 w-4 text-primary" aria-hidden="true" />
        {messages.employeesTitle}
      </h2>

      <p className="mt-0.5 text-xs text-text-subtle">{messages.employeesHint}</p>

      <ul className="mt-3 grid gap-3 sm:grid-cols-3">
        {funcionarios.map((funcionario) => {
          const Icon = FUNCIONARIO_ICON[funcionario.id];
          const texto = messages.employees[funcionario.id];
          const liberado = requisitoCumprido(funcionario, melhorias);
          const key = `contratar:${funcionario.id}`;
          const pending = pendingAction === key;
          const pode = !busy && podeContratar(funcionario, melhorias, moedas);
          const requisito =
            funcionario.requisitoMelhoria && funcionario.requisitoNivel !== null
              ? messages.requires(
                  messages.improvements[funcionario.requisitoMelhoria].name,
                  funcionario.requisitoNivel,
                )
              : null;

          return (
            <li
              key={funcionario.id}
              data-testid={`taverna-funcionario-${funcionario.id}`}
              className={cn(
                "flex min-w-0 flex-col rounded-xl border p-3",
                funcionario.contratado
                  ? "border-emerald-500/40 bg-emerald-500/10"
                  : "border-border/60 bg-muted/20",
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="flex min-w-0 items-center gap-1.5 text-sm font-bold text-foreground">
                  <Icon className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />

                  <span className="truncate">{texto.name}</span>
                </span>
                {funcionario.contratado ? (
                  <Check className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                ) : !liberado ? (
                  <Lock className="h-3.5 w-3.5 shrink-0 text-text-subtle" aria-hidden="true" />
                ) : null}
              </div>

              <p className="mt-1 text-xs text-text-subtle">{texto.description}</p>

              <p className="mt-2 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                {messages.productionBonus(funcionario.bonusProducaoPercentual)}
              </p>
              {funcionario.bonusReputacaoPorHora > 0 ? (
                <p className="text-[11px] font-medium text-violet-700 dark:text-violet-300">
                  {messages.reputationBonus(funcionario.bonusReputacaoPorHora)}
                </p>
              ) : null}
              {!liberado && requisito ? (
                <p className="mt-1 text-[11px] text-text-subtle">{requisito}</p>
              ) : null}

              <Button
                type="button"
                size="sm"
                variant={funcionario.contratado ? "secondary" : "default"}
                className="mt-3 w-full"
                data-testid={`taverna-contratar-${funcionario.id}`}
                disabled={!pode}
                onClick={() => {
                  onSound("hire");
                  onHire(funcionario.id);
                }}
              >
                {funcionario.contratado
                  ? messages.hired
                  : !liberado
                    ? messages.locked
                    : pending
                      ? messages.hiring
                      : messages.hireButton(funcionario.custo)}
              </Button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Receitas: o que a cozinha desbloqueia e o bônus de produção de cada uma. */
export function TavernaRecipes({ receitas }: TavernaRecipesProps) {
  const messages = useMessages().taverna;

  return (
    <section className="surface-card p-4 sm:p-5" aria-labelledby="taverna-recipes-title">
      <h2 id="taverna-recipes-title" className="flex items-center gap-1.5 text-base font-bold">
        <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
        {messages.recipesTitle}
      </h2>

      <p className="mt-0.5 text-xs text-text-subtle">{messages.recipesHint}</p>

      <ul className="mt-3 grid gap-2 sm:grid-cols-3">
        {receitas.map((receita) => {
          const texto = messages.recipes[receita.id];
          return (
            <li
              key={receita.id}
              data-testid={`taverna-receita-${receita.id}`}
              className={cn(
                "min-w-0 rounded-xl border p-3",
                receita.desbloqueada
                  ? "border-amber-500/40 bg-amber-500/10"
                  : "border-border/60 bg-muted/20 opacity-80",
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-sm font-bold text-foreground">{texto.name}</span>
                {receita.desbloqueada ? (
                  <Check className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                ) : (
                  <Lock className="h-3.5 w-3.5 shrink-0 text-text-subtle" aria-hidden="true" />
                )}
              </div>

              <p className="mt-1 text-xs text-text-subtle">{texto.description}</p>

              <p
                className={cn(
                  "mt-2 text-[11px] font-semibold",
                  receita.desbloqueada
                    ? "text-emerald-700 dark:text-emerald-300"
                    : "text-text-subtle",
                )}
              >
                {receita.desbloqueada
                  ? messages.recipeUnlocked
                  : messages.recipeLocked(receita.requisitoCozinha)}
              </p>
              {receita.desbloqueada ? (
                <p className="text-[11px] font-medium text-amber-700 dark:text-amber-300">
                  {messages.recipeBonus(receita.bonusProducaoPercentual)}
                </p>
              ) : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Objetivos diários: progresso, recompensa em Faíscas e resgate idempotente. */
export function TavernaObjectives({
  objetivos,
  pendingAction,
  onClaim,
  onSound,
}: TavernaObjectivesProps) {
  const messages = useMessages().taverna;
  const busy = pendingAction !== null;

  return (
    <section className="surface-card p-4 sm:p-5" aria-labelledby="taverna-objectives-title">
      <h2 id="taverna-objectives-title" className="flex items-center gap-1.5 text-base font-bold">
        <Star className="h-4 w-4 text-amber-500" aria-hidden="true" />
        {messages.objectivesTitle}
      </h2>

      <p className="mt-0.5 text-xs text-text-subtle">{messages.objectivesHint}</p>

      <ul className="mt-3 space-y-2">
        {objetivos.map((objetivo) => {
          const texto = messages.objectives[objetivo.id];
          const percent = percentualObjetivo(objetivo);
          const key = `resgatar:${objetivo.id}`;
          const pending = pendingAction === key;
          const pode = !busy && podeResgatar(objetivo);
          const resgatado = objetivo.resgatado;

          return (
            <li
              key={objetivo.id}
              data-testid={`taverna-objetivo-${objetivo.id}`}
              className="flex min-w-0 flex-wrap items-center gap-3 rounded-xl border border-border/60 bg-muted/20 p-3"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold text-foreground">{texto.name}</span>
                  {objetivo.concluido && !resgatado ? (
                    <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
                      {messages.objectiveDone}
                    </span>
                  ) : null}
                </div>

                <p className="text-xs text-text-subtle">{texto.description}</p>

                <div
                  role="progressbar"
                  aria-label={messages.progressLabel(texto.name)}
                  aria-valuemin={0}
                  aria-valuemax={objetivo.alvo}
                  aria-valuenow={objetivo.progresso}
                  className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted"
                >
                  <div
                    className={cn(
                      "h-full w-[var(--taverna-progress)] rounded-full motion-safe:transition-[width] motion-safe:duration-500",
                      objetivo.concluido ? "bg-emerald-500" : "bg-amber-500",
                    )}
                    style={{ "--taverna-progress": `${percent}%` }}
                  />
                </div>

                <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-text-subtle">
                  <span>{messages.objectiveProgress(objetivo.progresso, objetivo.alvo)}</span>

                  <span>{messages.objectiveReward(objetivo.recompensaMf)}</span>
                </div>
              </div>

              <Button
                type="button"
                size="sm"
                className="shrink-0"
                data-testid={`taverna-resgatar-${objetivo.id}`}
                disabled={!pode}
                onClick={() => {
                  onSound("claim");
                  onClaim(objetivo.id);
                }}
              >
                {resgatado
                  ? messages.claimed
                  : pending
                    ? messages.claiming
                    : messages.claimButton(objetivo.recompensaMf)}
              </Button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
