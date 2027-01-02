import { useState } from "react";

import {
  Activity,
  Brush,
  Cat,
  ChevronRight,
  Fish,
  Gamepad2,
  Grid2X2,
  History,
  Layers,
  Lock,
  Music,
  Play,
  Rocket,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Star,
  Target,
  Trophy,
  Type,
  Wallet,
  Zap,
} from "lucide-react";

import { cn } from "../../../lib/utils.js";
import { useMessages } from "../../../messages/messages-context.js";
import type { ExperienciasHubProps } from "../../../types/domain/games/experiencias-hub-props.js";
import { AppLink } from "../../../ui/app-link.js";

const TONES = {
  aim: {
    Icon: Target,
    badge: "bg-sky-500/15 text-sky-600 dark:text-sky-400",
  },
  memory: {
    Icon: Music,
    badge: "bg-fuchsia-500/15 text-fuchsia-600 dark:text-fuchsia-400",
  },
  timing: {
    Icon: Layers,
    badge: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
  },
  rhythm: {
    Icon: Activity,
    badge: "bg-rose-500/15 text-rose-600 dark:text-rose-400",
  },
  fishing: {
    Icon: Fish,
    badge: "bg-cyan-500/15 text-cyan-700 dark:text-cyan-300",
  },
  dodge: {
    Icon: Rocket,
    badge: "bg-indigo-500/15 text-indigo-600 dark:text-indigo-400",
  },
  pairs: {
    Icon: Grid2X2,
    badge: "bg-cyan-500/15 text-cyan-600 dark:text-cyan-400",
  },
  cats: {
    Icon: Cat,
    badge: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  },
  circuit: {
    Icon: Zap,
    badge: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  },
} as const;

const HIGHLIGHT_TONES = {
  words: {
    Icon: Type,
    card: "border-emerald-500/40 bg-gradient-to-br from-emerald-500/15 via-card to-card",
    badge: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  },
  edraw: {
    Icon: Brush,
    card: "border-amber-500/40 bg-gradient-to-br from-amber-500/15 via-card to-card",
    badge: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  },
} as const;

/** Hub /experiencias: destaques, filtros por categoria, favoritos e cartões das brincadeiras. */
export function ExperienciasHub({
  items,
  highlights = [],
  history = [],
  achievements = [],
  favorites = [],
  balanceLabel,
  balanceHref,
  onToggleFavorite,
}: ExperienciasHubProps) {
  const messages = useMessages().experienciasHub;
  const [filter, setFilter] = useState("all");
  const favoriteIds = new Set(favorites);
  const categories = [...new Set(items.map((item) => item.category))];
  const isFavoritesFilter = filter === "favorites";
  const activeCategory = filter.startsWith("category:") ? filter.slice("category:".length) : null;
  const showFavorites = Boolean(onToggleFavorite) || favorites.length > 0;
  let visibleItems = items;
  if (isFavoritesFilter) {
    visibleItems = items.filter((item) => favoriteIds.has(item.id));
  } else if (activeCategory !== null) {
    visibleItems = items.filter((item) => item.category === activeCategory);
  } else if (favoriteIds.size > 0) {
    visibleItems = [
      ...items.filter((item) => favoriteIds.has(item.id)),
      ...items.filter((item) => !favoriteIds.has(item.id)),
    ];
  }
  const chipClass = (active: boolean) =>
    cn(
      "inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition",
      active
        ? "border-primary bg-primary text-primary-foreground"
        : "border-border/60 bg-muted/30 text-muted-foreground hover:bg-muted/60 hover:text-foreground",
    );

  return (
    <section
      className="mx-auto w-full max-w-4xl space-y-5"
      aria-labelledby="experiencias-hub-title"
    >
      <header className="surface-card p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-primary">
              <Sparkles className="h-3.5 w-3.5" />
              {messages.kicker}
            </p>

            <h1
              id="experiencias-hub-title"
              className="mt-1 flex items-center gap-2 text-2xl font-black sm:text-3xl"
            >
              <Gamepad2 className="h-7 w-7 shrink-0 text-primary" aria-hidden="true" />
              {messages.title}
            </h1>

            <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{messages.subtitle}</p>
          </div>

          {balanceLabel ? (
            balanceHref ? (
              <AppLink
                href={balanceHref}
                data-testid="experiencias-balance"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-700 no-underline transition hover:bg-amber-500/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary dark:text-amber-300"
              >
                <Wallet className="h-3.5 w-3.5" aria-hidden="true" />

                <span>{messages.balanceTitle}:</span>

                <strong className="tabular-nums">{balanceLabel}</strong>

                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />

                <span className="sr-only">{messages.balanceOpen}</span>
              </AppLink>
            ) : (
              <span
                data-testid="experiencias-balance"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-700 dark:text-amber-300"
              >
                <Wallet className="h-3.5 w-3.5" aria-hidden="true" />

                <span>{messages.balanceTitle}:</span>

                <strong className="tabular-nums">{balanceLabel}</strong>
              </span>
            )
          ) : null}
        </div>

        <p className="mt-3 flex items-start gap-2 rounded-xl border border-border/60 bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
          <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />

          <span>{messages.dailyNote}</span>
        </p>
      </header>

      {highlights.length > 0 ? (
        <section aria-labelledby="experiencias-highlights-title" className="space-y-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" />

            <h2
              id="experiencias-highlights-title"
              className="text-sm font-black uppercase tracking-wider text-primary"
            >
              {messages.highlightsTitle}
            </h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {highlights.map((item) => {
              const tone = HIGHLIGHT_TONES[item.tone];
              const Icon = tone.Icon;
              return (
                <AppLink
                  key={item.id}
                  href={item.href}
                  data-testid={`experiencias-highlight-${item.id}`}
                  className={cn(
                    "group relative flex flex-col gap-3 overflow-hidden rounded-2xl border-2 p-5 text-inherit no-underline shadow-sm transition-transform hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary sm:p-6",
                    tone.card,
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <span
                      className={cn(
                        "grid h-12 w-12 shrink-0 place-items-center rounded-2xl",
                        tone.badge,
                      )}
                    >
                      <Icon className="h-6 w-6" />
                    </span>

                    <span className="rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-primary">
                      {messages.highlightBadge}
                    </span>
                  </div>

                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                      {item.kicker}
                    </p>

                    <h3 className="mt-0.5 text-2xl font-black">{item.title}</h3>

                    <p className="mt-1.5 text-sm text-muted-foreground">{item.description}</p>
                  </div>

                  <span className="mt-auto inline-flex w-fit items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-sm font-bold text-primary-foreground transition-transform group-hover:scale-105">
                    <Play className="h-3.5 w-3.5" />
                    {item.cta}
                  </span>
                </AppLink>
              );
            })}
          </div>
        </section>
      ) : null}

      {history.length > 0 ? (
        <section aria-labelledby="experiencias-history-title" className="space-y-3">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-primary" aria-hidden="true" />

            <h2
              id="experiencias-history-title"
              className="text-sm font-black uppercase tracking-wider text-primary"
            >
              {messages.historyTitle}
            </h2>
          </div>

          <div className="grid gap-2 sm:grid-cols-2" data-testid="experiencias-history">
            {history.map((entry) => (
              <AppLink
                key={entry.id}
                href={entry.href}
                data-testid={`experiencias-history-${entry.id}`}
                className="surface-card flex items-center justify-between gap-3 px-4 py-3 text-inherit no-underline transition-transform hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
              >
                <span className="min-w-0">
                  <span className="block truncate text-sm font-bold">{entry.title}</span>

                  <span className="block text-[11px] text-muted-foreground">
                    {entry.playedAtLabel}
                  </span>
                </span>

                <span className="shrink-0 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-bold tabular-nums text-primary">
                  {messages.historyScore(entry.score)}
                </span>
              </AppLink>
            ))}
          </div>
        </section>
      ) : null}

      {achievements.length > 0 ? (
        <section aria-labelledby="experiencias-achievements-title" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Trophy className="h-4 w-4 text-amber-500" aria-hidden="true" />

              <h2
                id="experiencias-achievements-title"
                className="text-sm font-black uppercase tracking-wider text-primary"
              >
                {messages.achievementsTitle}
              </h2>
            </div>

            <span
              className="rounded-full border border-border/60 bg-muted/40 px-2.5 py-1 text-[11px] font-semibold tabular-nums text-muted-foreground"
              data-testid="experiencias-achievements-progress"
            >
              {messages.achievementsProgress(
                achievements.filter((achievement) => achievement.unlocked).length,
                achievements.length,
              )}
            </span>
          </div>

          <ul className="grid gap-2 sm:grid-cols-2" data-testid="experiencias-achievements">
            {achievements.map((achievement) => (
              <li
                key={achievement.id}
                data-testid={`experiencias-achievement-${achievement.id}`}
                data-unlocked={achievement.unlocked ? "true" : "false"}
                className={cn(
                  "flex items-start gap-2.5 rounded-xl border p-3",
                  achievement.unlocked
                    ? "border-amber-500/40 bg-amber-500/10"
                    : "border-border/60 bg-muted/20 opacity-75",
                )}
              >
                <span
                  className={cn(
                    "mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full",
                    achievement.unlocked
                      ? "bg-amber-500/20 text-amber-600 dark:text-amber-300"
                      : "bg-muted text-muted-foreground",
                  )}
                >
                  {achievement.unlocked ? (
                    <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </span>

                <div className="min-w-0">
                  <p className="text-sm font-bold text-foreground">{achievement.title}</p>

                  <p className="text-[11px] text-muted-foreground">{achievement.description}</p>

                  <p
                    className={cn(
                      "mt-1 text-[10px] font-semibold uppercase tracking-wider",
                      achievement.unlocked
                        ? "text-amber-700 dark:text-amber-300"
                        : "text-muted-foreground",
                    )}
                  >
                    {achievement.unlocked
                      ? messages.achievementUnlocked
                      : messages.achievementLocked}
                    {achievement.unlocked && achievement.achievedAtLabel
                      ? ` · ${achievement.achievedAtLabel}`
                      : ""}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div
        className="flex flex-wrap items-center gap-2"
        role="group"
        aria-label={messages.filterLabel}
        data-testid="experiencias-filters"
      >
        <button
          type="button"
          aria-pressed={filter === "all"}
          onClick={() => setFilter("all")}
          data-testid="experiencias-filter-all"
          className={chipClass(filter === "all")}
        >
          {messages.allCategory}
        </button>

        {showFavorites ? (
          <button
            type="button"
            aria-pressed={isFavoritesFilter}
            onClick={() => setFilter("favorites")}
            data-testid="experiencias-filter-favorites"
            className={chipClass(isFavoritesFilter)}
          >
            <Star className="h-3.5 w-3.5" aria-hidden="true" />
            {messages.favoritesCategory}
          </button>
        ) : null}

        {categories.map((category) => {
          const key = `category:${category}`;
          return (
            <button
              key={category}
              type="button"
              aria-pressed={filter === key}
              data-category={category}
              onClick={() => setFilter(key)}
              className={chipClass(filter === key)}
            >
              {category}
            </button>
          );
        })}
      </div>

      {visibleItems.length === 0 ? (
        <p
          className="surface-card p-5 text-sm text-muted-foreground"
          role="status"
          data-testid="experiencias-empty"
        >
          {isFavoritesFilter ? messages.favoritesEmpty : messages.emptyFilter}
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {visibleItems.map((item) => {
            const tone = TONES[item.tone];
            const Icon = tone.Icon;
            const isFavorite = favoriteIds.has(item.id);
            return (
              <article key={item.id} className="relative h-full">
                <AppLink
                  href={item.href}
                  data-testid={`experiencias-card-${item.id}`}
                  className="group surface-card flex h-full flex-col gap-3 p-5 text-inherit no-underline transition-transform hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                >
                  <div
                    className={cn(
                      "flex items-start justify-between gap-3",
                      onToggleFavorite && "pr-10",
                    )}
                  >
                    <span
                      className={cn(
                        "grid h-11 w-11 shrink-0 place-items-center rounded-2xl",
                        tone.badge,
                      )}
                    >
                      <Icon className="h-6 w-6" />
                    </span>

                    <span className="rounded-full border border-border/60 bg-muted/40 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      {item.category}
                    </span>
                  </div>

                  <div>
                    <h2 className="text-xl font-black">{item.title}</h2>

                    <p className="text-sm font-medium text-primary">{item.tagline}</p>

                    <p className="mt-1.5 text-sm text-muted-foreground">{item.description}</p>
                  </div>

                  {item.rewardLabel || item.riskLabel ? (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {item.rewardLabel ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                          <Sparkles className="h-3 w-3" aria-hidden="true" />
                          {item.rewardLabel}
                        </span>
                      ) : null}

                      {item.riskLabel ? (
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold",
                            item.riskFree
                              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                              : "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300",
                          )}
                        >
                          {item.riskFree ? (
                            <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                          ) : (
                            <ShieldAlert className="h-3 w-3" aria-hidden="true" />
                          )}
                          {item.riskLabel}
                        </span>
                      ) : null}
                    </div>
                  ) : null}

                  <div className="mt-auto flex items-center justify-between gap-3 pt-2">
                    <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Trophy className="h-3.5 w-3.5 text-amber-500" />
                      {item.bestScore > 0 ? messages.best(item.bestScore) : messages.noBest}
                    </span>

                    <span className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1.5 text-sm font-bold text-primary-foreground transition-transform group-hover:scale-105">
                      <Play className="h-3.5 w-3.5" />
                      {messages.play}
                    </span>
                  </div>
                </AppLink>

                {onToggleFavorite ? (
                  <button
                    type="button"
                    aria-pressed={isFavorite}
                    aria-label={
                      isFavorite
                        ? messages.favoriteRemove(item.title)
                        : messages.favoriteAdd(item.title)
                    }
                    data-testid={`experiencias-favorite-${item.id}`}
                    onClick={() => onToggleFavorite(item.id)}
                    className={cn(
                      "absolute right-3 top-3 z-10 grid h-9 w-9 place-items-center rounded-full border border-border/60 bg-background/85 text-muted-foreground shadow-sm backdrop-blur transition hover:text-amber-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary",
                      isFavorite && "border-amber-400/70 text-amber-500",
                    )}
                  >
                    <Star
                      className={cn("h-4 w-4", isFavorite && "fill-current")}
                      aria-hidden="true"
                    />
                  </button>
                ) : null}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
