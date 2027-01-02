import { Flame, Skull, Sparkles, Swords } from "lucide-react";

import {
  descricaoEvento,
  nomeHabilidade,
  nomeInimigo,
  nomeItem,
} from "../../../lib/games/cronicas-eventos.js";
import {
  comportamentoCronicas,
  percentualCronicas,
  tomIntencaoCronicas,
} from "../../../lib/games/cronicas.js";
import { cn } from "../../../lib/utils.js";
import { useMessages } from "../../../messages/messages-context.js";
import type { CronicasCombatProps } from "../../../types/domain/games/cronicas-combat-props.js";
import type { CronicasIntencaoTom } from "../../../types/domain/games/cronicas-intencao-tom.js";
import { Button } from "../../../ui/button.js";

import { CronicasCombatScene } from "./cronicas-scene.js";

const INTENT_STYLES: Record<CronicasIntencaoTom, string> = {
  perigo: "border-rose-500/50 bg-rose-500/10 text-rose-800 dark:text-rose-200",
  aviso: "border-amber-500/50 bg-amber-500/10 text-amber-800 dark:text-amber-200",
  cura: "border-emerald-500/50 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200",
  veneno: "border-violet-500/50 bg-violet-500/10 text-violet-800 dark:text-violet-200",
  neutro: "border-sky-500/40 bg-sky-500/10 text-sky-800 dark:text-sky-200",
};

/** Combate por turnos das Crônicas: inimigo com intenção visível, ações e diário do turno. */
export function CronicasCombat({
  expedicao,
  classe,
  heroiHp,
  heroiHpMax,
  veneno,
  mp,
  habilidade,
  consumiveis,
  log,
  pendingAction,
  onAction,
  onSound,
}: CronicasCombatProps) {
  const copy = useMessages().cronicas;
  const inimigo = expedicao.inimigo;
  const zona = copy.zones[expedicao.zona];
  const nomeInimigoAtual = nomeInimigo(copy, inimigo.id);
  const comportamento = comportamentoCronicas(inimigo.comportamento);
  const infoComportamento = copy.behaviors[comportamento];
  const intencaoTexto = copy.intents[inimigo.intencao] ?? copy.intents.ataque;
  const tom = tomIntencaoCronicas(inimigo.intencao);
  const busy = pendingAction !== null;
  const hpPercent = percentualCronicas(inimigo.hp, inimigo.hpMax);
  const custoHabilidade = habilidade?.custoMp ?? 0;
  const podeHabilidade = habilidade !== null && mp >= custoHabilidade && !busy;
  const nomeHab = nomeHabilidade(copy, habilidade?.id ?? null);
  const eventosVisiveis = log
    .map((evento) =>
      descricaoEvento(copy, evento, {
        nomeInimigo: nomeInimigoAtual,
        inimigoId: inimigo.id,
        chefeAtual: expedicao.chefe,
        nomeHabilidade: nomeHab,
      }),
    )
    .filter((texto): texto is string => texto !== null)
    .slice(-6);

  return (
    <section
      className="surface-card space-y-4 p-4 sm:p-5"
      aria-labelledby="cronicas-combate-title"
      data-testid="cronicas-combate"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-wider text-primary">
            {copy.combatTitle}
          </p>

          <h2 id="cronicas-combate-title" className="text-lg font-black tracking-tight">
            {zona.name}
          </h2>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-1.5 text-[11px] font-semibold">
          <span
            data-testid="cronicas-combate-passo"
            className="rounded-full border border-border/60 bg-card/80 px-2.5 py-1 text-text-subtle"
          >
            {copy.combatStep(expedicao.passo, expedicao.totalPassos)}
          </span>
          {expedicao.apostaOuro > 0 ? (
            <span className="rounded-full border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-amber-800 dark:text-amber-200">
              {copy.combatWager(expedicao.apostaOuro)}
            </span>
          ) : null}
        </div>
      </div>

      <ol className="flex items-center gap-1.5" aria-hidden="true">
        {Array.from({ length: expedicao.totalPassos }, (_, index) => index + 1).map((passo) => (
          <li
            key={passo}
            className={cn(
              "h-1.5 flex-1 rounded-full",
              passo < expedicao.passo
                ? "bg-emerald-500"
                : passo === expedicao.passo
                  ? "bg-primary"
                  : "bg-muted",
            )}
          />
        ))}
      </ol>

      <CronicasCombatScene
        zona={expedicao.zona}
        classe={classe}
        inimigo={inimigo}
        chefe={expedicao.chefe}
        heroiHp={heroiHp}
        heroiHpMax={heroiHpMax}
        pendingAction={pendingAction}
      />

      <div
        data-testid="cronicas-inimigo"
        className={cn(
          "rounded-xl border p-3 sm:p-4",
          expedicao.chefe ? "border-rose-500/50 bg-rose-500/10" : "border-border/60 bg-muted/20",
        )}
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3
                className="text-lg font-black tracking-tight text-foreground"
                data-testid="cronicas-inimigo-nome"
              >
                {nomeInimigoAtual}
              </h3>
              {expedicao.chefe ? (
                <span className="rounded-full border border-rose-500/40 bg-rose-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-rose-800 dark:text-rose-200">
                  {copy.combatBossTag}
                </span>
              ) : null}
              {inimigo.enfurecido ? (
                <span className="rounded-full border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-800 dark:text-amber-200">
                  {copy.enemyFury}
                </span>
              ) : null}
              {inimigo.esquivo ? (
                <span className="rounded-full border border-sky-500/40 bg-sky-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-sky-800 dark:text-sky-200">
                  {copy.enemyEvasion}
                </span>
              ) : null}
            </div>

            <p className="mt-1 text-xs text-text-subtle">
              <span className="font-semibold text-foreground">{infoComportamento.name}</span>
              {" · "}
              {infoComportamento.description}
            </p>
          </div>

          <Skull
            className={cn(
              "h-7 w-7 shrink-0",
              expedicao.chefe ? "text-rose-500" : "text-text-subtle",
            )}
            aria-hidden="true"
          />
        </div>

        <div className="mt-3">
          <div className="flex items-center justify-between gap-2 text-xs font-semibold">
            <span>{copy.enemyHpLabel(nomeInimigoAtual)}</span>

            <span data-testid="cronicas-inimigo-hp" className="tabular-nums">
              {copy.enemyHpValue(inimigo.hp, inimigo.hpMax)}
            </span>
          </div>

          <div
            role="progressbar"
            aria-label={copy.enemyHpLabel(nomeInimigoAtual)}
            aria-valuemin={0}
            aria-valuemax={inimigo.hpMax}
            aria-valuenow={inimigo.hp}
            className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-muted"
          >
            <div
              className="h-full w-[var(--cronicas-enemy-hp)] rounded-full bg-rose-500 motion-safe:transition-[width] motion-safe:duration-300"
              style={{ "--cronicas-enemy-hp": `${hpPercent}%` }}
            />
          </div>

          <p className="mt-1 text-[11px] text-text-subtle">
            {copy.enemyStats(inimigo.ataque, inimigo.defesa)}
          </p>
        </div>

        <div
          data-testid="cronicas-intencao"
          className={cn(
            "mt-3 flex flex-wrap items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold",
            INTENT_STYLES[tom],
          )}
        >
          <Flame className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />

          <span className="opacity-80">{copy.enemyIntentLabel}</span>

          <span>{intencaoTexto}</span>
        </div>

        {veneno ? (
          <p
            data-testid="cronicas-veneno"
            className="mt-2 rounded-lg border border-violet-500/40 bg-violet-500/10 px-2.5 py-1.5 text-xs font-semibold text-violet-800 dark:text-violet-200"
          >
            {copy.poisonActive(veneno.turnos, veneno.dano)}
          </p>
        ) : null}
      </div>

      <div className="space-y-3">
        <p className="text-xs text-text-subtle">{copy.combatHint}</p>

        <div className="grid gap-2 sm:grid-cols-3">
          <Button
            type="button"
            data-testid="cronicas-acao-atacar"
            disabled={busy}
            onClick={() => {
              onSound("hit");
              onAction("atacar");
            }}
          >
            <Swords className="h-4 w-4" aria-hidden="true" />
            {pendingAction === "acao:atacar" ? copy.acting : copy.actionAttack}
          </Button>

          <Button
            type="button"
            variant="secondary"
            data-testid="cronicas-acao-habilidade"
            aria-label={copy.actionSkillHint(nomeHab)}
            disabled={!podeHabilidade}
            onClick={() => {
              onSound("skill");
              onAction("habilidade");
            }}
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            {pendingAction === "acao:habilidade"
              ? copy.acting
              : mp >= custoHabilidade
                ? copy.actionSkill(nomeHab, custoHabilidade)
                : copy.actionSkillNoMp(nomeHab)}
          </Button>

          <Button
            type="button"
            variant="outline"
            data-testid="cronicas-acao-defender"
            disabled={busy}
            onClick={() => {
              onSound("guard");
              onAction("defender");
            }}
          >
            {pendingAction === "acao:defender" ? copy.acting : copy.actionDefend}
          </Button>
        </div>

        <p className="rounded-lg border border-border/60 bg-muted/20 px-2.5 py-1.5 text-[11px] text-text-subtle">
          {copy.actionDefendHint(2)}
        </p>

        <div className="space-y-1.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-text-subtle">
            {copy.actionItemLabel}
          </p>
          {consumiveis.length === 0 ? (
            <p className="text-xs text-text-subtle" data-testid="cronicas-sem-consumiveis">
              {copy.actionNoItems}
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {consumiveis.map((item) => (
                <Button
                  key={item.id}
                  type="button"
                  size="sm"
                  variant="secondary"
                  data-testid={`cronicas-usar-${item.id}`}
                  disabled={busy}
                  onClick={() => {
                    onSound("heal");
                    onAction("item", item.id);
                  }}
                >
                  {pendingAction === `acao:item:${item.id}`
                    ? copy.acting
                    : copy.actionItem(nomeItem(copy, item.id), item.qtd)}
                </Button>
              ))}
            </div>
          )}
        </div>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          data-testid="cronicas-acao-fugir"
          disabled={expedicao.chefe || busy}
          onClick={() => {
            onSound("flee");
            onAction("fugir");
          }}
        >
          {expedicao.chefe
            ? copy.actionFleeBlocked
            : pendingAction === "acao:fugir"
              ? copy.acting
              : copy.actionFlee}
        </Button>
      </div>

      <div className="border-t border-border/60 pt-3">
        <h3 className="text-sm font-bold">{copy.logTitle}</h3>
        {eventosVisiveis.length === 0 ? (
          <p className="mt-1 text-xs text-text-subtle" data-testid="cronicas-log-vazio">
            {copy.logEmpty}
          </p>
        ) : (
          <ol data-testid="cronicas-log" className="mt-2 space-y-1 text-xs text-text-subtle">
            {eventosVisiveis.map((texto, index) => (
              <li
                key={`${index}-${texto}`}
                data-testid="cronicas-log-evento"
                className="rounded-lg bg-muted/30 px-2.5 py-1.5 text-foreground"
              >
                {texto}
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}
