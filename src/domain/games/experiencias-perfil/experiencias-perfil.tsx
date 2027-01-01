import { CalendarCheck, Flame, RotateCcw, Sparkles, Trophy } from "lucide-react";

import { cn } from "../../../lib/utils.js";
import { useMessages } from "../../../messages/messages-context.js";
import type { ExperienciasPerfilProps } from "../../../types/domain/games/experiencias-perfil-props.js";
import { AppLink } from "../../../ui/app-link.js";
import { Button } from "../../../ui/button.js";

/** Sequência diária e recorde pessoal de um jogo de /experiencias. */
export function ExperienciasPerfil({
  gameTitle,
  authenticated,
  loading,
  error,
  onRetry,
  loginHref,
  streakDays,
  longestStreak,
  playedToday,
  bestScore,
  rank,
}: ExperienciasPerfilProps) {
  const messages = useMessages().experienciasPerfil;

  return (
    <section
      className="surface-card mx-auto mt-4 w-full max-w-2xl p-4 sm:p-6"
      aria-labelledby="experiencias-perfil-title"
      data-testid="experiencias-perfil"
    >
      <h2 id="experiencias-perfil-title" className="flex items-center gap-2 text-lg font-bold">
        <Flame className="h-5 w-5 text-amber-500" />
        {messages.title}
      </h2>

      <p className="mt-0.5 text-xs text-muted-foreground">{messages.subtitle}</p>

      {!authenticated ? (
        <p className="mt-4 text-sm text-muted-foreground">
          {messages.login}{" "}
          <AppLink href={loginHref} className="font-semibold text-primary underline">
            {messages.loginAction}
          </AppLink>
        </p>
      ) : null}

      {authenticated && loading ? (
        <p className="mt-4 text-sm text-muted-foreground" role="status">
          {messages.loading}
        </p>
      ) : null}

      {authenticated && error ? (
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

      {authenticated && !loading && !error ? (
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          <div className="rounded-lg border border-border/50 bg-muted/20 px-3 py-2">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              <Flame className="h-3.5 w-3.5 text-amber-500" />
              {messages.streak(streakDays)}
            </p>

            <p
              className={cn(
                "mt-1 flex items-center gap-1.5 text-xs",
                playedToday
                  ? "font-semibold text-emerald-600 dark:text-emerald-400"
                  : "text-muted-foreground",
              )}
              data-testid="experiencias-perfil-today"
              data-played-today={playedToday}
            >
              <CalendarCheck className="h-3.5 w-3.5" />
              {playedToday ? messages.playedToday : messages.playToday}
            </p>
          </div>

          <div className="rounded-lg border border-border/50 bg-muted/20 px-3 py-2">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              {messages.longest(longestStreak)}
            </p>
          </div>

          <div className="rounded-lg border border-border/50 bg-muted/20 px-3 py-2">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              <Trophy className="h-3.5 w-3.5 text-amber-500" />
              {bestScore > 0
                ? messages.best(gameTitle, bestScore, rank)
                : messages.noBest(gameTitle)}
            </p>
          </div>
        </div>
      ) : null}
    </section>
  );
}
