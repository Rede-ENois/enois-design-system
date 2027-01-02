import { Coins, Heart, Skull, Sparkles, Swords, Zap } from "lucide-react";

import { cn } from "../../../lib/utils.js";
import { useMessages } from "../../../messages/messages-context.js";
import type { FortalezaInimigoId } from "../../../types/domain/games/fortaleza-inimigo-id.js";
import type { FortalezaReportProps } from "../../../types/domain/games/fortaleza-report-props.js";

/** Relatório de uma onda simulada pelo servidor: totais e últimos eventos. */
export function FortalezaReport({ relatorio }: FortalezaReportProps) {
  const copy = useMessages().fortaleza;
  const eventos = relatorio.eventos.slice(-8);

  function nomeInimigo(id: string): string {
    return id in copy.enemies ? copy.enemies[id as FortalezaInimigoId] : id;
  }

  return (
    <section
      className="surface-card space-y-3 p-4 sm:p-5"
      aria-labelledby="fortaleza-relatorio-title"
      data-testid="fortaleza-relatorio"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="fortaleza-relatorio-title" className="text-base font-bold">
          {copy.reportTitle(relatorio.onda)}
        </h2>
        {relatorio.vitoria ? (
          <span
            data-testid="fortaleza-relatorio-vitoria"
            className="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300"
          >
            {copy.reportVictory}
          </span>
        ) : null}
        {relatorio.derrota ? (
          <span
            data-testid="fortaleza-relatorio-derrota"
            className="rounded-full border border-rose-500/40 bg-rose-500/10 px-2.5 py-1 text-xs font-bold text-rose-700 dark:text-rose-300"
          >
            {copy.reportDefeat}
          </span>
        ) : null}
      </div>

      <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold">
        <span
          data-testid="fortaleza-relatorio-abates"
          className="inline-flex items-center gap-1 rounded-full border border-border/60 bg-muted/30 px-2 py-0.5 text-foreground"
        >
          <Skull className="h-3 w-3 text-rose-500" aria-hidden="true" />
          {copy.reportAbates(relatorio.abates)}
        </span>

        <span
          data-testid="fortaleza-relatorio-vazamentos"
          className="inline-flex items-center gap-1 rounded-full border border-border/60 bg-muted/30 px-2 py-0.5 text-foreground"
        >
          <Heart className="h-3 w-3 text-rose-500" aria-hidden="true" />
          {copy.reportVazamentos(relatorio.vazamentos)}
        </span>

        <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-amber-800 dark:text-amber-200">
          <Coins className="h-3 w-3" aria-hidden="true" />
          {copy.reportOuro(relatorio.ouroGanho)}
        </span>

        <span className="inline-flex items-center gap-1 rounded-full border border-violet-500/40 bg-violet-500/10 px-2 py-0.5 text-violet-800 dark:text-violet-200">
          <Sparkles className="h-3 w-3" aria-hidden="true" />
          {copy.reportPontuacao(relatorio.pontuacaoGanha)}
        </span>

        <span className="inline-flex items-center gap-1 rounded-full border border-border/60 bg-muted/30 px-2 py-0.5 text-foreground">
          <Swords className="h-3 w-3 text-primary" aria-hidden="true" />
          {copy.reportDano(relatorio.danoTotal)}
        </span>
        {relatorio.curas > 0 ? (
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 text-emerald-800 dark:text-emerald-200">
            <Heart className="h-3 w-3" aria-hidden="true" />
            {copy.reportCuras(relatorio.curas)}
          </span>
        ) : null}
        {relatorio.invocacoes > 0 ? (
          <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/40 bg-rose-500/10 px-2 py-0.5 text-rose-800 dark:text-rose-200">
            <Zap className="h-3 w-3" aria-hidden="true" />
            {copy.reportInvocacoes(relatorio.invocacoes)}
          </span>
        ) : null}
      </div>

      <div>
        <h3 className="text-[11px] font-semibold uppercase tracking-wider text-text-subtle">
          {copy.reportEventsTitle}
        </h3>
        {eventos.length === 0 ? (
          <p
            className="mt-1 text-xs text-text-subtle"
            data-testid="fortaleza-relatorio-eventos-vazio"
          >
            {copy.reportEventsEmpty}
          </p>
        ) : (
          <ul
            data-testid="fortaleza-relatorio-eventos"
            className={cn("mt-1 space-y-1 text-xs text-text-subtle")}
          >
            {eventos.map((evento, index) => (
              <li
                key={`${evento.tick}-${index}-${evento.tipo}`}
                className="rounded-lg bg-muted/30 px-2.5 py-1 text-foreground"
              >
                {evento.tipo === "abate"
                  ? copy.eventos.abate(nomeInimigo(evento.ref), evento.valor)
                  : evento.tipo === "vazamento"
                    ? copy.eventos.vazamento(nomeInimigo(evento.ref), evento.valor)
                    : evento.tipo === "cura"
                      ? copy.eventos.cura(nomeInimigo(evento.ref), evento.valor)
                      : copy.eventos.invocacao(nomeInimigo(evento.ref), evento.valor)}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
