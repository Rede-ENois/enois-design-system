import { RotateCcw, Trophy } from "lucide-react";

import { cn } from "../../../lib/utils.js";
import { useMessages } from "../../../messages/messages-context.js";
import type { ExperienciasRankingProps } from "../../../types/domain/games/experiencias-ranking-props.js";
import { Button } from "../../../ui/button.js";

/** Ranking público de um jogo de /experiencias: top com posição, pessoa e recorde validado. */
export function ExperienciasRanking({
  gameTitle,
  entries,
  loading,
  error,
  onRetry,
}: ExperienciasRankingProps) {
  const messages = useMessages().experienciasRanking;

  return (
    <section
      className="surface-card mx-auto mt-4 w-full max-w-2xl p-4 sm:p-6"
      aria-labelledby="experiencias-ranking-title"
      data-testid="experiencias-ranking"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="experiencias-ranking-title" className="flex items-center gap-2 text-lg font-bold">
            <Trophy className="h-5 w-5 text-amber-500" />
            {messages.title(gameTitle)}
          </h2>

          <p className="mt-0.5 text-xs text-muted-foreground">{messages.subtitle}</p>
        </div>
      </div>

      {loading ? (
        <p className="mt-4 text-sm text-muted-foreground" role="status">
          {messages.loading}
        </p>
      ) : null}

      {error ? (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <p className="text-sm text-destructive" role="alert">
            {messages.error}
          </p>

          <Button type="button" variant="outline" size="sm" className="gap-1.5" onClick={onRetry}>
            <RotateCcw className="h-3.5 w-3.5" />
            {messages.retry}
          </Button>
        </div>
      ) : null}

      {!loading && !error && entries.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">{messages.empty}</p>
      ) : null}

      {!loading && !error && entries.length > 0 ? (
        <ol className="mt-3 space-y-1.5">
          {entries.map((entry) => (
            <li
              key={`${entry.position}-${entry.username}`}
              className={cn(
                "flex items-center gap-3 rounded-lg border border-border/50 px-3 py-2 text-sm",
                entry.position === 1 ? "bg-amber-500/10" : "bg-muted/20",
              )}
            >
              <span
                className={cn(
                  "grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-black tabular-nums",
                  entry.position === 1
                    ? "bg-amber-500 text-white"
                    : "bg-muted text-muted-foreground",
                )}
              >
                {entry.position}
              </span>

              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{entry.name}</span>

                <span className="block truncate text-xs text-muted-foreground">
                  @{entry.username}
                </span>
              </span>

              <span className="shrink-0 font-bold tabular-nums">
                {messages.points(entry.score)}
              </span>
            </li>
          ))}
        </ol>
      ) : null}
    </section>
  );
}
