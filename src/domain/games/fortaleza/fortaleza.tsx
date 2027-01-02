import { useEffect, useMemo, useRef } from "react";

import { ArrowLeft, Loader2, RefreshCw, Sparkles, Swords, Volume2, VolumeX } from "lucide-react";

import { createFortalezaSound } from "../../../lib/games/fortaleza-sound.js";
import { mapaState } from "../../../lib/games/fortaleza.js";
import { useMessages } from "../../../messages/messages-context.js";
import type { FortalezaProps } from "../../../types/domain/games/fortaleza-props.js";
import type { FortalezaSoundName } from "../../../types/domain/games/fortaleza-sound-name.js";
import { AppLink } from "../../../ui/app-link.js";
import { Button } from "../../../ui/button.js";
import { KENNEY_SPRITES } from "../../cosmetics/kenney-sprites.js";

import { FortalezaBattle } from "./fortaleza-battle.js";
import { FortalezaLobby } from "./fortaleza-lobby.js";
import { FortalezaReport } from "./fortaleza-report.js";

/**
 * Última Fortaleza: tower defense persistente com simulação de ondas no servidor. A view mostra
 * o lobby (mapas, dificuldade, desafio diário com entrada opcional em Faíscas, conquistas e
 * ranking) e o campo de batalha (tabuleiro 9×9, torres, melhorias/especializações e relatório da
 * onda). Textos em useMessages().fortaleza, cores por tokens e sprites Kenney CC0.
 */
export function FortalezaDefense({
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
  report = null,
  ranking,
  rankingLoading = false,
  onRankingSelect,
  onStart,
  onStartChallenge,
  onBuild,
  onUpgrade,
  onSpecialize,
  onSell,
  onStartWave,
  onAbandon,
  onClaimAchievement,
  onClaimChallenge,
}: FortalezaProps) {
  const copy = useMessages().fortaleza;
  const sound = useMemo(() => createFortalezaSound(), []);
  const soundOnRef = useRef(soundEnabled);
  const prevErrorRef = useRef<string | null>(null);
  const lastReportRef = useRef<string | null>(null);

  useEffect(() => {
    soundOnRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    if (actionError && prevErrorRef.current !== actionError && soundOnRef.current) {
      sound.error();
    }
    prevErrorRef.current = actionError;
  }, [actionError, sound]);

  useEffect(() => {
    if (!report) return;
    const key = `${state?.version ?? 0}:${report.onda}:${report.vitoria ? "v" : report.derrota ? "d" : "c"}`;
    if (lastReportRef.current === key) return;
    lastReportRef.current = key;
    if (!soundOnRef.current) return;
    if (report.vitoria) sound.victory();
    else if (report.derrota) sound.defeat();
  }, [report, state?.version, sound]);

  function playSound(name: FortalezaSoundName) {
    if (soundOnRef.current) sound[name]();
  }

  const header = (
    <header className="relative overflow-hidden rounded-2xl border border-border/60 bg-gradient-to-b from-sky-500/15 via-emerald-500/10 to-transparent p-4 sm:p-5">
      <img
        src={KENNEY_SPRITES["pine-01"]}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-5 -right-2 h-28 w-28 select-none opacity-50"
      />
      <img
        src={KENNEY_SPRITES["tree-03"]}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-4 right-20 h-20 w-20 select-none opacity-40"
      />
      <img
        src={KENNEY_SPRITES["bush-01"]}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute bottom-2 right-36 h-8 w-8 select-none opacity-50"
      />
      <img
        src={KENNEY_SPRITES["star-01"]}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute top-4 right-8 h-4 w-4 select-none opacity-50"
      />
      <img
        src={KENNEY_SPRITES["puff-02"]}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute top-10 left-1/2 h-10 w-10 select-none opacity-30"
      />

      <div className="relative flex flex-wrap items-center justify-between gap-2">
        {backHref ? (
          <AppLink
            href={backHref}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-subtle underline-offset-2 hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            {copy.backToHub}
          </AppLink>
        ) : (
          <span />
        )}

        <div className="flex items-center gap-2">
          {walletHref ? (
            <AppLink
              href={walletHref}
              data-testid="fortaleza-wallet"
              className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-800 dark:text-amber-200"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />

              <span>{copy.wallet}</span>
              {walletLabel ? <span data-testid="fortaleza-wallet-label">{walletLabel}</span> : null}
            </AppLink>
          ) : null}

          {onToggleSound ? (
            <button
              type="button"
              onClick={onToggleSound}
              aria-label={soundEnabled ? copy.soundOn : copy.soundOff}
              title={soundEnabled ? copy.soundOn : copy.soundOff}
              data-testid="fortaleza-som"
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
        {copy.kicker}
      </p>

      <h1
        id="fortaleza-title"
        className="relative mt-0.5 text-2xl font-black tracking-tight text-foreground"
      >
        {copy.title}
      </h1>

      <p className="relative mt-1 max-w-xl text-sm text-text-subtle">{copy.subtitle}</p>
    </header>
  );

  if (loading && !state) {
    return (
      <section
        className="mx-auto w-full max-w-4xl space-y-4"
        aria-labelledby="fortaleza-title"
        data-testid="fortaleza-defesa"
      >
        {header}
        <p
          className="surface-card flex items-center gap-2 p-5 text-sm text-text-subtle"
          role="status"
        >
          <Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden="true" />
          {copy.loading}
        </p>
      </section>
    );
  }

  if (loadError && !state) {
    return (
      <section
        className="mx-auto w-full max-w-4xl space-y-4"
        aria-labelledby="fortaleza-title"
        data-testid="fortaleza-defesa"
      >
        {header}
        <div className="surface-card space-y-3 p-5" role="alert">
          <p className="text-sm text-text-subtle">{copy.loadError}</p>

          <Button type="button" variant="secondary" onClick={onRetryLoad}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            {copy.retry}
          </Button>
        </div>
      </section>
    );
  }

  if (!state) return null;

  const partida = state.partida;
  const mapa = partida ? mapaState(state, partida.mapa) : null;

  return (
    <section
      className="mx-auto w-full max-w-4xl space-y-4"
      aria-labelledby="fortaleza-title"
      data-testid="fortaleza-defesa"
    >
      {header}

      {actionError ? (
        <p
          role="alert"
          data-testid="fortaleza-action-error"
          className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-sm font-medium text-rose-700 dark:text-rose-300"
        >
          {actionError}
        </p>
      ) : null}

      {report ? <FortalezaReport relatorio={report} /> : null}

      {partida && mapa ? (
        <FortalezaBattle
          mapa={mapa}
          partida={partida}
          pendingAction={pendingAction}
          onBuild={onBuild}
          onUpgrade={onUpgrade}
          onSpecialize={onSpecialize}
          onSell={onSell}
          onStartWave={onStartWave}
          onAbandon={onAbandon}
          onSound={playSound}
        />
      ) : (
        <FortalezaLobby
          state={state}
          pendingAction={pendingAction}
          onStart={onStart}
          onStartChallenge={onStartChallenge}
          onClaimAchievement={onClaimAchievement}
          onClaimChallenge={onClaimChallenge}
          onSound={playSound}
          ranking={ranking}
          rankingLoading={rankingLoading}
          onRankingSelect={onRankingSelect}
        />
      )}

      <footer className="flex items-center justify-center gap-1.5 px-1 pb-2 text-center text-[11px] text-text-subtle">
        <Swords className="h-3 w-3 shrink-0" aria-hidden="true" />

        <span>{copy.credits}</span>
      </footer>
    </section>
  );
}
