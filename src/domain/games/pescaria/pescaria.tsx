import { useEffect, useMemo, useRef } from "react";

import {
  ArrowLeft,
  Check,
  Fish,
  Loader2,
  RefreshCw,
  Sparkles,
  Volume2,
  VolumeX,
} from "lucide-react";

import { createPescariaSound } from "../../../lib/games/pescaria-sound.js";
import { percentualXp } from "../../../lib/games/pescaria.js";
import { cn } from "../../../lib/utils.js";
import { useMessages } from "../../../messages/messages-context.js";
import type { PescariaProps } from "../../../types/domain/games/pescaria-props.js";
import type { PescariaSoundName } from "../../../types/domain/games/pescaria-sound-name.js";
import type { PescariaState } from "../../../types/domain/games/pescaria-state.js";
import type { PescariaUltimoResultado } from "../../../types/domain/games/pescaria-ultimo-resultado.js";
import { AppLink } from "../../../ui/app-link.js";
import { Button } from "../../../ui/button.js";
import { KENNEY_PESCARIA_SPRITES } from "../../cosmetics/kenney-pescaria-sprites.js";

import {
  PescariaConquistas,
  PescariaDesafio,
  PescariaLivro,
  PescariaLoja,
  PescariaRanking,
  PescariaSaco,
} from "./pescaria-sections.js";
import { PESCARIA_PEIXE_SPRITE } from "./pescaria-sprites.js";
import { PescariaStage } from "./pescaria-stage.js";

function ResultadoCard({
  resultado,
  state,
}: {
  resultado: PescariaUltimoResultado;
  state: PescariaState;
}) {
  const copy = useMessages().pescaria;
  const capturado = resultado.desfecho === "capturado";
  const nome = resultado.peixeId ? copy.peixes[resultado.peixeId] : null;
  const successo = capturado || resultado.desfecho === "vazio";

  let textoFalha = copy.resultVazio;
  if (resultado.desfecho === "cedo" && nome) textoFalha = copy.resultCedo(nome);
  else if (resultado.desfecho === "tarde" && nome) textoFalha = copy.resultTarde(nome);
  else if (resultado.desfecho === "fora_da_zona" && nome) textoFalha = copy.resultFora(nome);
  else if (resultado.desfecho === "abandonado") textoFalha = copy.resultAbandoned;

  return (
    <section
      data-testid="pescaria-resultado"
      data-desfecho={resultado.desfecho}
      aria-live="polite"
      className={cn(
        "rounded-2xl border p-4",
        capturado
          ? resultado.qualidade === "perfeito"
            ? "border-amber-500/50 bg-amber-500/10"
            : "border-emerald-500/40 bg-emerald-500/10"
          : successo
            ? "border-border/60 bg-card/70"
            : "border-rose-500/40 bg-rose-500/10",
      )}
    >
      <p className="text-[11px] font-bold uppercase tracking-wider text-text-subtle">
        {copy.resultTitle}
        {resultado.desafio ? ` · ${copy.resultChallenge}` : ""}
      </p>

      {capturado && resultado.peixeId ? (
        <div className="mt-1.5 flex flex-wrap items-start gap-3">
          <img
            src={KENNEY_PESCARIA_SPRITES[PESCARIA_PEIXE_SPRITE[resultado.peixeId]]}
            alt=""
            aria-hidden="true"
            className="h-16 w-16 shrink-0 object-contain"
          />

          <div className="min-w-0 flex-1">
            <h2 className="text-base font-black text-foreground">
              {copy.resultCaptured(copy.peixes[resultado.peixeId], resultado.tamanhoCm ?? 0)}
            </h2>

            {resultado.qualidade ? (
              <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                {copy.resultQuality[resultado.qualidade]}
              </p>
            ) : null}

            <p className="mt-0.5 text-xs font-semibold text-foreground">
              {copy.resultRewards(
                copy.faiscas(resultado.valorMf ?? 0),
                resultado.conchas ?? 0,
                resultado.xp ?? 0,
              )}
            </p>

            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {resultado.recorde ? (
                <span
                  data-testid="pescaria-resultado-recorde"
                  className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 dark:text-emerald-200"
                >
                  <Check className="h-3 w-3" aria-hidden="true" />
                  {copy.resultRecord}
                </span>
              ) : null}

              {resultado.novoNoLivro ? (
                <span
                  data-testid="pescaria-resultado-novo"
                  className="inline-flex items-center gap-1 rounded-full border border-primary/40 bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary"
                >
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                  {copy.resultNewSpecies}
                </span>
              ) : null}

              {resultado.desafio && state.desafio.ativo ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:text-amber-200">
                  {copy.resultChallengeLeft(state.desafio.tentativasRestantes)}
                </span>
              ) : null}
            </div>
          </div>
        </div>
      ) : (
        <p className="mt-1 text-sm font-semibold text-foreground">{textoFalha}</p>
      )}
    </section>
  );
}

/**
 * Pescaria de Bolso: pesca casual persistente com fisga por reação e recolhida por timing. O
 * servidor decide o que morde, valida tempos e grava livro/saco/ranking; a view mostra as fases,
 * o palco ilustrado com sprites do Fish Pack (Kenney CC0), loja de conchas, desafio e conquistas.
 */
export function PescariaBolso({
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
  ranking,
  rankingLoading = false,
  ...acoes
}: PescariaProps) {
  const copy = useMessages().pescaria;
  const sound = useMemo(() => createPescariaSound(), []);
  const soundOnRef = useRef(soundEnabled);
  const prevErrorRef = useRef<string | null>(null);
  const prevResultadoRef = useRef<string | null>(null);
  const inicializadoRef = useRef(false);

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
    if (!state) return;
    const chave = state.ultimoResultado ? JSON.stringify(state.ultimoResultado) : null;
    if (!inicializadoRef.current) {
      inicializadoRef.current = true;
      prevResultadoRef.current = chave;
      return;
    }
    if (chave && chave !== prevResultadoRef.current && soundOnRef.current) {
      if (state.ultimoResultado?.desfecho === "capturado") sound.capture();
      else sound.miss();
    }
    prevResultadoRef.current = chave;
  }, [state, sound]);

  function playSound(name: PescariaSoundName) {
    if (soundOnRef.current) sound[name]();
  }

  const header = (
    <header className="relative overflow-hidden rounded-2xl border border-border/60 bg-gradient-to-b from-sky-500/20 via-cyan-500/10 to-transparent p-4 sm:p-5">
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <img
          src={KENNEY_PESCARIA_SPRITES["fish-red"]}
          alt=""
          className="pescaria-header__peixe absolute bottom-2 right-2 h-16 w-16 select-none object-contain opacity-95 sm:right-4 sm:h-24 sm:w-24"
        />
        <img
          src={KENNEY_PESCARIA_SPRITES["fish-orange"]}
          alt=""
          className="pescaria-header__peixe pescaria-header__peixe--b absolute bottom-14 right-16 h-9 w-9 select-none object-contain opacity-85 sm:bottom-20 sm:right-28 sm:h-12 sm:w-12"
        />
        <img
          src={KENNEY_PESCARIA_SPRITES["fish-green"]}
          alt=""
          className="pescaria-header__peixe pescaria-header__peixe--c absolute bottom-1 right-20 h-7 w-7 select-none object-contain opacity-80 sm:bottom-2 sm:right-32 sm:h-10 sm:w-10"
        />
        <img
          src={KENNEY_PESCARIA_SPRITES["bubble-a"]}
          alt=""
          className="absolute top-4 right-24 h-5 w-5 select-none opacity-60 sm:right-40"
        />
        <img
          src={KENNEY_PESCARIA_SPRITES["bubble-b"]}
          alt=""
          className="absolute bottom-5 right-20 h-3 w-3 select-none opacity-50 sm:right-36"
        />
      </div>

      <div className="relative">
        <div className="flex flex-wrap items-center justify-between gap-2">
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
                data-testid="pescaria-wallet"
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-amber-500/40 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-800 dark:text-amber-200"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />

                <span>{copy.wallet}</span>
                {walletLabel ? (
                  <span data-testid="pescaria-wallet-label">{walletLabel}</span>
                ) : null}
              </AppLink>
            ) : null}

            {onToggleSound ? (
              <button
                type="button"
                onClick={onToggleSound}
                aria-label={soundEnabled ? copy.soundOn : copy.soundOff}
                title={soundEnabled ? copy.soundOn : copy.soundOff}
                data-testid="pescaria-som"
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

        <div className="pr-16 sm:pr-28">
          <p className="mt-3 text-[11px] font-bold uppercase tracking-wider text-primary">
            {copy.kicker}
          </p>

          <h1
            id="pescaria-title"
            className="mt-0.5 text-2xl font-black tracking-tight text-foreground"
          >
            {copy.title}
          </h1>

          <p className="mt-1 max-w-xl text-sm text-text-subtle">{copy.subtitle}</p>
        </div>
      </div>
    </header>
  );

  if (loading && !state) {
    return (
      <section
        className="mx-auto w-full max-w-4xl space-y-4"
        aria-labelledby="pescaria-title"
        data-testid="pescaria-bolso"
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
        aria-labelledby="pescaria-title"
        data-testid="pescaria-bolso"
      >
        {header}

        <div className="surface-card space-y-3 p-5" role="alert">
          <p className="text-sm text-text-subtle">{copy.loadError}</p>

          <Button
            type="button"
            variant="secondary"
            className="w-full sm:w-auto"
            onClick={onRetryLoad}
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            {copy.retry}
          </Button>
        </div>
      </section>
    );
  }

  if (!state) return null;

  const jogador = state.jogador;
  const xp = percentualXp(jogador);
  const painel = {
    state,
    pendingAction,
    onSound: playSound,
    ...acoes,
    ranking,
    rankingLoading,
  };

  return (
    <section
      className="mx-auto w-full max-w-4xl space-y-4"
      aria-labelledby="pescaria-title"
      data-testid="pescaria-bolso"
    >
      {header}

      {actionError ? (
        <p
          role="alert"
          data-testid="pescaria-action-error"
          className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-sm font-medium text-rose-700 dark:text-rose-300"
        >
          {actionError}
        </p>
      ) : null}

      <section
        className="surface-card grid grid-cols-2 gap-3 p-4 sm:grid-cols-5 sm:p-5"
        aria-label={copy.playerTitle}
        data-testid="pescaria-jogador"
      >
        <div className="col-span-2 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-text-subtle">
              {copy.playerTitle}
            </p>

            <span className="text-xs font-bold text-primary">{copy.levelLabel(jogador.nivel)}</span>
          </div>

          <div
            className="mt-2 h-2.5 overflow-hidden rounded-full bg-muted"
            role="progressbar"
            aria-label={copy.playerTitle}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={xp}
          >
            <span
              className="block h-full w-[var(--pescaria-xp)] rounded-full bg-primary"
              style={{ "--pescaria-xp": `${xp}%` }}
            />
          </div>

          <p className="mt-1 text-[11px] text-text-subtle">
            {jogador.xpProximoNivel === null
              ? `${copy.xpLabel(jogador.xp, null)} · ${copy.xpMax}`
              : copy.xpLabel(jogador.xp, jogador.xpProximoNivel)}
          </p>
        </div>

        <div className="min-w-0 rounded-xl border border-border/50 bg-card/60 px-3 py-2">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-text-subtle">
            {copy.conchasLabel}
          </p>

          <p className="text-lg font-black text-foreground" data-testid="pescaria-conchas">
            {copy.conchasValue(jogador.conchas)}
          </p>
        </div>

        <div className="min-w-0 rounded-xl border border-border/50 bg-card/60 px-3 py-2">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-text-subtle">
            {copy.capturesLabel}
          </p>

          <p className="text-lg font-black text-foreground">
            {copy.capturesValue(jogador.totalCapturas)}
          </p>
        </div>

        <div className="col-span-2 min-w-0 rounded-xl border border-border/50 bg-card/60 px-3 py-2 sm:col-span-1">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-text-subtle">
            {copy.bookProgressLabel}
          </p>

          <p className="text-sm font-black text-foreground">
            {copy.bookProgressValue(jogador.especiesDescobertas, jogador.especiesTotal)}
          </p>
        </div>
      </section>

      {state.ultimoResultado ? (
        <ResultadoCard resultado={state.ultimoResultado} state={state} />
      ) : null}

      <PescariaStage {...painel} />
      <PescariaSaco {...painel} />
      <PescariaDesafio {...painel} />
      <PescariaLoja {...painel} />
      <PescariaLivro {...painel} />
      <PescariaConquistas {...painel} />
      <PescariaRanking {...painel} />

      <footer className="flex items-center justify-center gap-1.5 px-1 pb-2 text-center text-[11px] text-text-subtle">
        <Fish className="h-3 w-3 shrink-0" aria-hidden="true" />

        <span>{copy.credits}</span>
      </footer>
    </section>
  );
}
