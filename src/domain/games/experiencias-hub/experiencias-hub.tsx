import {
  Activity,
  Brush,
  Cat,
  Fish,
  Gamepad2,
  Grid2X2,
  Layers,
  Music,
  Play,
  Rocket,
  Sparkles,
  Target,
  Trophy,
  Type,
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

/** Hub /experiencias: destaques no topo e a porta de entrada das brincadeiras, uma por cartão. */
export function ExperienciasHub({ items, highlights = [] }: ExperienciasHubProps) {
  const messages = useMessages().experienciasHub;

  return (
    <section
      className="mx-auto w-full max-w-4xl space-y-5"
      aria-labelledby="experiencias-hub-title"
    >
      <header className="surface-card p-5 sm:p-7">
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

      <div className="grid gap-4 sm:grid-cols-2">
        {items.map((item) => {
          const tone = TONES[item.tone];
          const Icon = tone.Icon;
          return (
            <AppLink
              key={item.id}
              href={item.href}
              data-testid={`experiencias-card-${item.id}`}
              className="group surface-card flex flex-col gap-3 p-5 text-inherit no-underline transition-transform hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
            >
              <div className="flex items-start justify-between gap-3">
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
          );
        })}
      </div>
    </section>
  );
}
