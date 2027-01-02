import { useEffect, useMemo, useRef, useState } from "react";

import {
  ArrowLeft,
  Boxes,
  Layers,
  Loader2,
  RefreshCw,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
} from "lucide-react";

import { createMinaSound } from "../../../lib/games/mina-sound.js";
import {
  MINA_MAX_OFFLINE_MS,
  previewMina,
  proximaProfundidadeMina,
  vidaChefePercentual,
} from "../../../lib/games/mina.js";
import { cn } from "../../../lib/utils.js";
import { useMessages } from "../../../messages/messages-context.js";
import type { MinaProps } from "../../../types/domain/games/mina-props.js";
import type { MinaSoundName } from "../../../types/domain/games/mina-sound-name.js";
import type { MinaState } from "../../../types/domain/games/mina-state.js";
import { AppLink } from "../../../ui/app-link.js";
import { Button } from "../../../ui/button.js";
import { KENNEY_SPRITES } from "../../cosmetics/kenney-sprites.js";

import { MinaImprovements, MinaMilestones } from "./mina-sections.js";

/**
 * Mina Infinita: clicker incremental persistente. O servidor valida cliques, melhorias, escavação,
 * chefes e marcos; a view mostra a prévia local do minério, anima o golpe e desabilita o que está
 * pendente. Textos em useMessages().mina, cores por tokens e sprites Kenney CC0.
 */
export function MinaIdle({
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
  onMine,
  onHitBoss,
  onImprove,
  onDig,
  onClaim,
}: MinaProps) {
  const messages = useMessages().mina;
  const sound = useMemo(() => createMinaSound(), []);
  const soundOnRef = useRef(soundEnabled);
  const prevErrorRef = useRef<string | null>(null);
  const baseRef = useRef<{ key: string; at: number } | null>(null);
  const gainTimeoutRef = useRef<number | null>(null);
  const gainIdRef = useRef(1);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [gain, setGain] = useState<{ id: number; amount: number } | null>(null);

  useEffect(() => {
    soundOnRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    if (actionError && prevErrorRef.current !== actionError && soundOnRef.current) {
      sound.click();
    }
    prevErrorRef.current = actionError;
  }, [actionError, sound]);

  useEffect(() => {
    return () => {
      if (gainTimeoutRef.current !== null) window.clearTimeout(gainTimeoutRef.current);
    };
  }, []);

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
      ? Math.max(0, Math.min(MINA_MAX_OFFLINE_MS, nowMs - baseRef.current.at))
      : 0;
  const preview = useMemo(() => (state ? previewMina(state, elapsedMs) : null), [state, elapsedMs]);

  function playSound(name: MinaSoundName) {
    if (soundOnRef.current) sound[name]();
  }

  function showGain(amount: number) {
    const id = gainIdRef.current++;
    setGain({ id, amount });
    if (gainTimeoutRef.current !== null) window.clearTimeout(gainTimeoutRef.current);
    gainTimeoutRef.current = window.setTimeout(() => setGain(null), 650);
  }

  function handleMine() {
    if (!state) return;
    onMine(1);
    playSound("click");
    showGain(state.poderPorClique);
  }

  function handleBoss() {
    if (!state || state.chefeHp <= 0) return;
    onHitBoss(1);
    playSound("boss");
  }

  function handleDig() {
    playSound("dig");
    onDig();
  }

  const header = (
    <header className="relative overflow-hidden rounded-2xl border border-border/60 bg-gradient-to-b from-amber-500/15 via-orange-500/10 to-transparent p-4 sm:p-5">
      <img
        src={KENNEY_SPRITES["puff-01"]}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-4 left-4 h-20 w-20 select-none opacity-40"
      />
      <img
        src={KENNEY_SPRITES["puff-02"]}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-3 left-24 h-14 w-14 select-none opacity-30"
      />
      <img
        src={KENNEY_SPRITES["light-01"]}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute top-3 right-6 h-10 w-10 select-none opacity-50"
      />
      <img
        src={KENNEY_SPRITES["star-01"]}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute top-8 right-24 h-4 w-4 select-none opacity-50"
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
              data-testid="mina-wallet"
              className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-800 dark:text-amber-200"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />

              <span>{messages.wallet}</span>
              {walletLabel ? <span data-testid="mina-wallet-label">{walletLabel}</span> : null}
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
        id="mina-title"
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
        aria-labelledby="mina-title"
        data-testid="mina-idle"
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
        aria-labelledby="mina-title"
        data-testid="mina-idle"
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

  const proxima = proximaProfundidadeMina(state);
  const noMaximo = state.profundidade >= state.profundidadeMax;
  const chefeAtivo = state.chefeHp > 0;
  const podeCavar =
    !noMaximo && !chefeAtivo && preview.minerio >= proxima.custo && pendingAction === null;
  const bossPercent = vidaChefePercentual(state);
  const depthPercent = Math.round((state.profundidade / Math.max(1, state.profundidadeMax)) * 100);

  return (
    <section
      className="mx-auto w-full max-w-3xl space-y-4"
      aria-labelledby="mina-title"
      data-testid="mina-idle"
    >
      {header}

      {actionError ? (
        <p
          role="alert"
          data-testid="mina-action-error"
          className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-sm font-medium text-rose-700 dark:text-rose-300"
        >
          {actionError}
        </p>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-3">
        <div
          className="surface-card flex items-center justify-between gap-3 p-4"
          data-testid="mina-minerio"
        >
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-text-subtle">
              {messages.oreLabel}
            </p>

            <p className="truncate text-2xl font-black tabular-nums text-foreground">
              {preview.minerio.toLocaleString("pt-BR")}
            </p>

            <p className="text-xs text-amber-700 dark:text-amber-300">
              {messages.oreRate(state.minerioPorHora)}
            </p>
          </div>

          <Boxes className="h-7 w-7 shrink-0 text-amber-500" aria-hidden="true" />
        </div>

        <div
          className="surface-card flex items-center justify-between gap-3 p-4"
          data-testid="mina-cristais"
        >
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-text-subtle">
              {messages.crystalsLabel}
            </p>

            <p className="text-2xl font-black tabular-nums text-foreground">
              {state.cristais.toLocaleString("pt-BR")}
            </p>

            <p className="text-xs text-cyan-700 dark:text-cyan-300">
              {messages.bonusPercentual(state.bonusPercentual)}
            </p>
          </div>

          <Sparkles className="h-7 w-7 shrink-0 text-cyan-500" aria-hidden="true" />
        </div>

        <div
          className="surface-card flex flex-col justify-between gap-2 p-4"
          data-testid="mina-profundidade"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-text-subtle">
              {messages.depthLabel(state.profundidade, state.profundidadeMax)}
            </p>

            <Layers className="h-6 w-6 shrink-0 text-primary" aria-hidden="true" />
          </div>

          <div
            role="progressbar"
            aria-label={messages.progressLabel(messages.oreLabel)}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={depthPercent}
            className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
          >
            <div
              className="h-full w-[var(--mina-progress)] rounded-full bg-primary motion-safe:transition-[width] motion-safe:duration-500"
              style={{ "--mina-progress": `${Math.min(100, Math.max(0, depthPercent))}%` }}
            />
          </div>

          <p className="text-xs text-text-subtle">{messages.digNext(proxima.profundidade)}</p>
        </div>
      </div>

      <p
        className={cn(
          "rounded-xl border px-3 py-2 text-xs",
          state.producaoLimitadaOffline
            ? "border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-200"
            : "border-border/60 bg-muted/30 text-text-subtle",
        )}
        data-testid="mina-offline-notice"
      >
        {state.producaoLimitadaOffline ? messages.offlineCapActive : messages.offlineCapNotice}
      </p>

      <section className="surface-card p-4 sm:p-5" aria-labelledby="mina-arena-title">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="mina-arena-title" className="text-base font-bold">
            {messages.rockLabel}
          </h2>

          <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold">
            <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-amber-800 dark:text-amber-200">
              {messages.clickPower(state.poderPorClique)}
            </span>

            <span className="rounded-full border border-violet-500/30 bg-violet-500/10 px-2 py-0.5 text-violet-800 dark:text-violet-200">
              {messages.bonusPercentual(state.bonusPercentual)}
            </span>
          </div>
        </div>

        <div className="relative mt-3 flex flex-col items-center gap-3">
          <button
            type="button"
            data-testid="mina-minerar"
            onClick={handleMine}
            className="relative grid h-36 w-36 select-none place-items-center rounded-[44%] border-4 border-stone-600/60 bg-gradient-to-br from-stone-400 via-stone-500 to-stone-700 text-white shadow-inner transition-transform active:scale-95 motion-safe:hover:scale-[1.02] sm:h-40 sm:w-40"
          >
            <span className="flex flex-col items-center gap-1 px-3 text-center">
              <Boxes className="h-6 w-6" aria-hidden="true" />

              <span className="text-base font-black uppercase tracking-wide">
                {messages.mineButton}
              </span>
            </span>
          </button>

          {gain ? (
            <span
              key={gain.id}
              data-testid="mina-ganho"
              className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 text-sm font-black text-amber-600 motion-safe:animate-bounce dark:text-amber-300"
            >
              {messages.floatingGain(gain.amount)}
            </span>
          ) : null}

          <p className="max-w-sm text-center text-xs text-text-subtle">{messages.mineHint}</p>

          {chefeAtivo ? (
            <div
              data-testid="mina-chefe"
              className="w-full rounded-xl border border-rose-500/40 bg-rose-500/10 p-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-rose-800 dark:text-rose-200">
                  {messages.bossTitle(state.profundidade + 1)}
                </h3>

                <span className="text-xs font-semibold text-rose-700 dark:text-rose-300">
                  {messages.bossHp(state.chefeHp, state.chefeMaxHp)}
                </span>
              </div>

              <div
                role="progressbar"
                aria-label={messages.bossProgressLabel(state.profundidade + 1)}
                aria-valuemin={0}
                aria-valuemax={state.chefeMaxHp}
                aria-valuenow={state.chefeHp}
                className="mt-2 h-2 w-full overflow-hidden rounded-full bg-rose-950/20"
              >
                <div
                  className="h-full w-[var(--mina-boss)] rounded-full bg-rose-500 motion-safe:transition-[width] motion-safe:duration-300"
                  style={{ "--mina-boss": `${bossPercent}%` }}
                />
              </div>

              <p className="mt-1.5 text-xs text-text-subtle">{messages.bossHint}</p>

              <Button
                type="button"
                variant="destructive"
                size="sm"
                className="mt-2 w-full"
                data-testid="mina-golpear"
                disabled={pendingAction !== null && pendingAction !== "golpear"}
                onClick={handleBoss}
              >
                {pendingAction === "golpear" ? messages.bossHitting : messages.bossHitButton}
              </Button>
            </div>
          ) : null}

          <div className="flex w-full flex-col items-center gap-2 border-t border-border/60 pt-3">
            <Button
              type="button"
              data-testid="mina-escavar"
              className="w-full sm:w-auto"
              disabled={!podeCavar}
              onClick={handleDig}
            >
              {pendingAction === "escavar"
                ? messages.digging
                : noMaximo
                  ? messages.digMax
                  : chefeAtivo
                    ? messages.digBossBlocked
                    : messages.digCost(proxima.custo)}
            </Button>
          </div>
        </div>
      </section>

      <section className="surface-card p-4 sm:p-5" aria-labelledby="mina-relics-title">
        <h2 id="mina-relics-title" className="flex items-center gap-1.5 text-base font-bold">
          <Trophy className="h-4 w-4 text-amber-500" aria-hidden="true" />
          {messages.relicsTitle}
        </h2>

        <p className="mt-0.5 text-xs text-text-subtle">{messages.relicsHint}</p>
        {state.reliquias.length === 0 ? (
          <p className="mt-2 text-xs text-text-subtle" data-testid="mina-reliquias-vazio">
            {messages.relicsEmpty}
          </p>
        ) : (
          <ul className="mt-2 flex flex-wrap gap-1.5" data-testid="mina-reliquias">
            {state.reliquias.map((id, index) => {
              const depth = Number(id.split("_")[1] ?? 0);
              return (
                <li
                  key={id}
                  className="rounded-full border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-[11px] font-semibold text-amber-800 dark:text-amber-200"
                >
                  {messages.relicLabel(depth > 0 ? depth : index + 1)}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <MinaImprovements
        melhorias={state.melhorias}
        minerio={preview.minerio}
        cristais={state.cristais}
        pendingAction={pendingAction}
        onImprove={onImprove}
        onSound={playSound}
      />
      <MinaMilestones
        marcos={state.marcos}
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
