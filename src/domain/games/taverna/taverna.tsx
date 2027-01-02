import { useEffect, useMemo, useRef, useState } from "react";

import {
  ArrowLeft,
  Award,
  CircleDollarSign,
  Loader2,
  RefreshCw,
  Volume2,
  VolumeX,
} from "lucide-react";

import { createTavernaSound } from "../../../lib/games/taverna-sound.js";
import { TAVERNA_MAX_OFFLINE_MS, previewTaverna } from "../../../lib/games/taverna.js";
import { cn } from "../../../lib/utils.js";
import { useMessages } from "../../../messages/messages-context.js";
import type { TavernaProps } from "../../../types/domain/games/taverna-props.js";
import type { TavernaSoundName } from "../../../types/domain/games/taverna-sound-name.js";
import { AppLink } from "../../../ui/app-link.js";
import { Button } from "../../../ui/button.js";
import { KENNEY_SPRITES } from "../../cosmetics/kenney-sprites.js";

import { TavernaScene } from "./taverna-scene.js";
import {
  TavernaEmployees,
  TavernaImprovements,
  TavernaObjectives,
  TavernaRecipes,
} from "./taverna-sections.js";

/**
 * Taverna Idle: gerenciamento persistente. O servidor valida e grava tudo (inclusive o tick
 * offline); a view só mostra a prévia local entre respostas, deixa claro o que está pendente e
 * dispara as ações. Textos em useMessages().taverna, cores por tokens e sprites Kenney CC0.
 */
export function TavernaIdle({
  loading,
  loadError,
  onRetryLoad,
  state,
  pendingAction = null,
  actionError = null,
  soundEnabled = true,
  onToggleSound,
  backHref,
  walletHref,
  walletLabel,
  onImprove,
  onHire,
  onClaim,
}: TavernaProps) {
  const messages = useMessages().taverna;
  const sound = useMemo(() => createTavernaSound(), []);
  const soundOnRef = useRef(soundEnabled);
  const prevErrorRef = useRef<string | null>(null);
  const baseRef = useRef<{ key: string; at: number } | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    soundOnRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    if (actionError && prevErrorRef.current !== actionError && soundOnRef.current) sound.error();
    prevErrorRef.current = actionError;
  }, [actionError, sound]);

  useEffect(() => {
    if (!state) return;
    const key = `${state.version}:${state.servidorEm}`;
    if (baseRef.current?.key !== key) {
      baseRef.current = { key, at: Date.now() };
      setNowMs(Date.now());
    }
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [state]);

  const elapsedMs =
    state && baseRef.current?.key === `${state.version}:${state.servidorEm}`
      ? Math.max(0, Math.min(TAVERNA_MAX_OFFLINE_MS, nowMs - baseRef.current.at))
      : 0;
  const preview = useMemo(
    () => (state ? previewTaverna(state, elapsedMs) : null),
    [state, elapsedMs],
  );

  function playSound(name: TavernaSoundName) {
    if (soundOnRef.current) sound[name]();
  }

  const header = (
    <header className="relative overflow-hidden rounded-2xl border border-border/60 bg-gradient-to-b from-sky-500/15 via-amber-500/10 to-transparent p-4 sm:p-5">
      <img
        src={KENNEY_SPRITES["cloud-01"]}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute -top-4 right-10 h-16 w-16 select-none opacity-50"
      />
      <img
        src={KENNEY_SPRITES["cloud-02"]}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute top-2 right-28 h-10 w-10 select-none opacity-40"
      />
      <img
        src={KENNEY_SPRITES["tree-03"]}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-3 right-2 h-20 w-20 select-none opacity-70"
      />
      <img
        src={KENNEY_SPRITES["bush-01"]}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-2 right-20 h-10 w-10 select-none opacity-70"
      />
      <img
        src={KENNEY_SPRITES["star-01"]}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute top-3 right-4 h-5 w-5 select-none opacity-60"
      />

      <div className="relative flex flex-wrap items-center justify-between gap-2">
        {backHref ? (
          <AppLink
            href={backHref}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-subtle underline-offset-2 hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            {messages.backToHub}
          </AppLink>
        ) : (
          <span />
        )}

        <div className="flex items-center gap-2">
          {walletHref ? (
            <AppLink
              href={walletHref}
              data-testid="taverna-wallet"
              className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-800 dark:text-amber-200"
            >
              <CircleDollarSign className="h-3.5 w-3.5" aria-hidden="true" />

              <span>{messages.wallet}</span>
              {walletLabel ? <span data-testid="taverna-wallet-label">{walletLabel}</span> : null}
            </AppLink>
          ) : null}

          {onToggleSound ? (
            <button
              type="button"
              onClick={onToggleSound}
              aria-label={soundEnabled ? messages.soundOn : messages.soundOff}
              title={soundEnabled ? messages.soundOn : messages.soundOff}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border/60 bg-card/80 text-text-subtle hover:text-foreground"
            >
              {soundEnabled ? (
                <Volume2 className="h-4 w-4" aria-hidden="true" />
              ) : (
                <VolumeX className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          ) : null}
        </div>
      </div>

      <p className="relative mt-3 text-[11px] font-bold uppercase tracking-wider text-primary">
        {messages.kicker}
      </p>

      <h1
        id="taverna-title"
        className="relative mt-0.5 text-2xl font-black tracking-tight text-foreground"
      >
        {messages.title}
      </h1>

      <p className="relative mt-1 max-w-xl text-sm text-text-subtle">{messages.subtitle}</p>
    </header>
  );

  if (loading && !state) {
    return (
      <section
        className="mx-auto w-full max-w-3xl space-y-4"
        aria-labelledby="taverna-title"
        data-testid="taverna-idle"
      >
        {header}
        <p
          className="surface-card flex items-center gap-2 p-5 text-sm text-text-subtle"
          role="status"
        >
          <Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden="true" />
          {messages.loading}
        </p>
      </section>
    );
  }

  if (loadError && !state) {
    return (
      <section
        className="mx-auto w-full max-w-3xl space-y-4"
        aria-labelledby="taverna-title"
        data-testid="taverna-idle"
      >
        {header}
        <div className="surface-card space-y-3 p-5" role="alert">
          <p className="text-sm text-text-subtle">{messages.loadError}</p>

          <Button type="button" variant="secondary" onClick={onRetryLoad}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            {messages.retry}
          </Button>
        </div>
      </section>
    );
  }

  if (!state || !preview) return null;

  return (
    <section
      className="mx-auto w-full max-w-3xl space-y-4"
      aria-labelledby="taverna-title"
      data-testid="taverna-idle"
    >
      {header}

      {actionError ? (
        <p
          role="alert"
          data-testid="taverna-action-error"
          className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-sm font-medium text-rose-700 dark:text-rose-300"
        >
          {actionError}
        </p>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2">
        <div
          className="surface-card flex items-center justify-between gap-3 p-4"
          data-testid="taverna-moedas"
        >
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-text-subtle">
              {messages.coinsLabel}
            </p>

            <p className="text-2xl font-black tabular-nums text-foreground">
              {preview.moedas.toLocaleString("pt-BR")}
            </p>

            <p className="text-xs text-amber-700 dark:text-amber-300">
              {messages.ratePerHour(state.moedasPorHora)}
            </p>
          </div>

          <CircleDollarSign className="h-8 w-8 shrink-0 text-amber-500" aria-hidden="true" />
        </div>

        <div
          className="surface-card flex items-center justify-between gap-3 p-4"
          data-testid="taverna-reputacao"
        >
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-text-subtle">
              {messages.reputationLabel}
            </p>

            <p className="text-2xl font-black tabular-nums text-foreground">
              {preview.reputacao.toLocaleString("pt-BR")}
            </p>

            <p className="text-xs text-violet-700 dark:text-violet-300">
              {messages.ratePerHour(state.reputacaoPorHora)}
            </p>
          </div>

          <Award className="h-8 w-8 shrink-0 text-violet-500" aria-hidden="true" />
        </div>
      </div>

      <p
        className={cn(
          "rounded-xl border px-3 py-2 text-xs",
          state.producaoLimitadaOffline
            ? "border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-200"
            : "border-border/60 bg-muted/30 text-text-subtle",
        )}
        data-testid="taverna-offline-notice"
      >
        {state.producaoLimitadaOffline ? messages.offlineCapActive : messages.offlineCapNotice}
      </p>

      <TavernaScene
        melhorias={state.melhorias}
        funcionarios={state.funcionarios}
        reputacao={preview.reputacao}
      />
      <TavernaImprovements
        melhorias={state.melhorias}
        moedas={preview.moedas}
        pendingAction={pendingAction}
        onImprove={onImprove}
        onSound={playSound}
      />
      <TavernaEmployees
        funcionarios={state.funcionarios}
        melhorias={state.melhorias}
        moedas={preview.moedas}
        pendingAction={pendingAction}
        onHire={onHire}
        onSound={playSound}
      />
      <TavernaRecipes receitas={state.receitas} />
      <TavernaObjectives
        objetivos={preview.objetivos}
        pendingAction={pendingAction}
        onClaim={onClaim}
        onSound={playSound}
      />

      <footer className="space-y-1 px-1 pb-2 text-[11px] text-text-subtle">
        <p>{messages.credits}</p>

        <p>{messages.offlineCapNotice}</p>
      </footer>
    </section>
  );
}
