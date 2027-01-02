import { useEffect, useMemo, useRef } from "react";

import {
  ArrowLeft,
  Coins,
  Droplet,
  Heart,
  Loader2,
  RefreshCw,
  Shield,
  Sparkles,
  Swords,
  Target,
  Volume2,
  VolumeX,
  Zap,
} from "lucide-react";

import { heroiSpriteCronicas } from "../../../lib/games/cronicas-cena.js";
import { descricaoEvento, nomeHabilidade } from "../../../lib/games/cronicas-eventos.js";
import { createCronicasSound } from "../../../lib/games/cronicas-sound.js";
import {
  CRONICAS_CLASSES,
  consumiveisCronicas,
  percentualCronicas,
} from "../../../lib/games/cronicas.js";
import { useMessages } from "../../../messages/messages-context.js";
import type { CronicasAtributoId } from "../../../types/domain/games/cronicas-atributo-id.js";
import type { CronicasProps } from "../../../types/domain/games/cronicas-props.js";
import type { CronicasSoundName } from "../../../types/domain/games/cronicas-sound-name.js";
import { AppLink } from "../../../ui/app-link.js";
import { Button } from "../../../ui/button.js";
import { KENNEY_PLATFORMER_SPRITES } from "../../cosmetics/kenney-platformer-sprites.js";
import { KENNEY_SPRITES } from "../../cosmetics/kenney-sprites.js";

import { CronicasCombat } from "./cronicas-combat.js";
import { CronicasHub } from "./cronicas-hub.js";

const ATRIBUTOS: readonly CronicasAtributoId[] = ["forca", "agilidade", "intelecto", "vitalidade"];

/**
 * Crônicas de Énóis: RPG persistente com combate por turnos validado no servidor. A view mostra
 * escolha de classe, ficha da personagem, combate com intenção do inimigo e diário, e o
 * acampamento (zonas com aposta opcional em ouro, diária, missões, conquistas, mochila, forja e
 * loja). Textos em useMessages().cronicas, cores por tokens e sprites Kenney CC0.
 */
export function CronicasRpg({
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
  onStart,
  onSpendAttribute,
  onStartExpedition,
  onAction,
  onRest,
  onEquip,
  onUnequip,
  onBuy,
  onCraft,
  onClaimMission,
  onClaimAchievement,
  onClaimDaily,
}: CronicasProps) {
  const copy = useMessages().cronicas;
  const sound = useMemo(() => createCronicasSound(), []);
  const soundOnRef = useRef(soundEnabled);
  const prevErrorRef = useRef<string | null>(null);
  const lastVersionRef = useRef<number | null>(null);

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
    if (lastVersionRef.current === null) {
      lastVersionRef.current = state.version;
      return;
    }
    if (state.version === lastVersionRef.current) return;
    lastVersionRef.current = state.version;
    if (!soundOnRef.current) return;
    if (state.log.some((evento) => evento.tipo === "derrota")) sound.defeat();
    else if (state.log.some((evento) => evento.tipo === "vitoria")) sound.victory();
  }, [state, sound]);

  function playSound(name: CronicasSoundName) {
    if (soundOnRef.current) sound[name]();
  }

  const header = (
    <header className="relative overflow-hidden rounded-2xl border border-border/60 bg-gradient-to-b from-emerald-500/15 via-amber-500/10 to-transparent p-4 sm:p-5">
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
        src={KENNEY_SPRITES["leaf-01"]}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute top-8 right-14 h-5 w-5 select-none opacity-50"
      />
      <img
        src={KENNEY_SPRITES["magic-05"]}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute top-4 right-6 h-8 w-8 select-none opacity-40"
      />
      <img
        src={KENNEY_SPRITES["star-01"]}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute top-3 left-1/2 h-4 w-4 select-none opacity-40"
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
              data-testid="cronicas-wallet"
              className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-800 dark:text-amber-200"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />

              <span>{copy.wallet}</span>
              {walletLabel ? <span data-testid="cronicas-wallet-label">{walletLabel}</span> : null}
            </AppLink>
          ) : null}

          {onToggleSound ? (
            <button
              type="button"
              onClick={onToggleSound}
              aria-label={soundEnabled ? copy.soundOn : copy.soundOff}
              title={soundEnabled ? copy.soundOn : copy.soundOff}
              data-testid="cronicas-som"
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
        id="cronicas-title"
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
        aria-labelledby="cronicas-title"
        data-testid="cronicas-rpg"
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
        aria-labelledby="cronicas-title"
        data-testid="cronicas-rpg"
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

  if (!state.iniciado || !state.classe) {
    return (
      <section
        className="mx-auto w-full max-w-4xl space-y-4"
        aria-labelledby="cronicas-title"
        data-testid="cronicas-rpg"
      >
        {header}

        {actionError ? (
          <p
            role="alert"
            data-testid="cronicas-action-error"
            className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-sm font-medium text-rose-700 dark:text-rose-300"
          >
            {actionError}
          </p>
        ) : null}

        <section
          className="surface-card p-4 sm:p-5"
          aria-labelledby="cronicas-start-title"
          data-testid="cronicas-escolha-classe"
        >
          <h2 id="cronicas-start-title" className="flex items-center gap-1.5 text-base font-bold">
            <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
            {copy.startTitle}
          </h2>

          <p className="mt-0.5 text-xs text-text-subtle">{copy.startHint}</p>

          <ul className="mt-3 grid gap-3 sm:grid-cols-3">
            {CRONICAS_CLASSES.map((classe) => {
              const info = copy.classes[classe.id];
              const habilidade = copy.abilities[classe.habilidadeId];
              const pending = pendingAction === `iniciar:${classe.id}`;
              return (
                <li
                  key={classe.id}
                  data-testid={`cronicas-classe-${classe.id}`}
                  className="flex flex-col rounded-xl border border-border/60 bg-muted/20 p-3"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="cena-cronicas__retrato-caixa" aria-hidden="true">
                      <img
                        src={KENNEY_PLATFORMER_SPRITES[heroiSpriteCronicas(classe.id)]}
                        alt=""
                        className="cena-cronicas__retrato"
                        draggable={false}
                      />
                    </span>

                    <p className="text-sm font-bold text-foreground">{info.name}</p>
                  </div>

                  <p className="mt-1 text-xs text-text-subtle">{info.description}</p>

                  <dl className="mt-3 grid grid-cols-2 gap-1.5 text-[11px]">
                    {ATRIBUTOS.map((atributo) => (
                      <div
                        key={atributo}
                        className="flex items-center justify-between gap-1 rounded-lg bg-card px-2 py-1"
                      >
                        <dt className="text-text-subtle">{copy.attributes[atributo]}</dt>

                        <dd className="font-bold tabular-nums text-foreground">
                          {classe.atributos[atributo]}
                        </dd>
                      </div>
                    ))}
                  </dl>

                  <div className="mt-3 rounded-lg border border-primary/30 bg-primary/5 p-2">
                    <p className="text-xs font-bold text-foreground">{habilidade.name}</p>

                    <p className="mt-0.5 text-[11px] text-text-subtle">{habilidade.description}</p>
                  </div>

                  <div className="mt-auto pt-3">
                    <Button
                      type="button"
                      size="sm"
                      className="w-full"
                      data-testid={`cronicas-iniciar-${classe.id}`}
                      disabled={pendingAction !== null}
                      onClick={() => {
                        playSound("click");
                        onStart(classe.id);
                      }}
                    >
                      {pending ? copy.starting : copy.startButton(info.name)}
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        <footer className="px-1 pb-2 text-center text-[11px] text-text-subtle">
          {copy.credits}
        </footer>
      </section>
    );
  }

  const classeInfo = copy.classes[state.classe];
  const habilidadeAtual = state.habilidades[0] ?? null;
  const consumiveis = consumiveisCronicas(state);
  const busy = pendingAction !== null;
  const emExpedicao = state.expedicao !== null;
  const ultimoTexto =
    !emExpedicao && state.log.length > 0
      ? ([...state.log]
          .reverse()
          .map((evento) =>
            descricaoEvento(copy, evento, {
              nomeInimigo: "",
              inimigoId: "",
              chefeAtual: false,
              nomeHabilidade: nomeHabilidade(copy, habilidadeAtual?.id ?? null),
            }),
          )
          .find((texto): texto is string => texto !== null) ?? null)
      : null;
  const xpPercent = percentualCronicas(state.xp, state.xpProximo);
  const hpPercent = percentualCronicas(state.hp, state.hpMax);
  const mpPercent = percentualCronicas(state.mp, state.mpMax);

  return (
    <section
      className="mx-auto w-full max-w-4xl space-y-4"
      aria-labelledby="cronicas-title"
      data-testid="cronicas-rpg"
    >
      {header}

      {actionError ? (
        <p
          role="alert"
          data-testid="cronicas-action-error"
          className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-sm font-medium text-rose-700 dark:text-rose-300"
        >
          {actionError}
        </p>
      ) : null}

      <section
        className="surface-card space-y-3 p-4 sm:p-5"
        aria-labelledby="cronicas-hero-title"
        data-testid="cronicas-hero"
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 id="cronicas-hero-title" className="flex items-center gap-1.5 text-base font-bold">
              <Swords className="h-4 w-4 text-primary" aria-hidden="true" />
              {copy.heroTitle}
            </h2>

            <p className="mt-0.5 text-xs text-text-subtle">
              {classeInfo.name}
              {" · "}
              <span data-testid="cronicas-nivel" className="font-semibold text-foreground">
                {copy.levelLabel(state.nivel, state.nivelMax)}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span
              data-testid="cronicas-ouro"
              className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-xs font-semibold text-amber-800 dark:text-amber-200"
            >
              <Coins className="h-3.5 w-3.5" aria-hidden="true" />
              {copy.goldValue(state.ouro)}
            </span>
          </div>
        </div>

        <div className="grid gap-2 sm:grid-cols-3">
          <div
            data-testid="cronicas-xp"
            className="rounded-xl border border-border/60 bg-muted/20 p-2.5"
          >
            <p className="flex items-center gap-1 text-[11px] font-semibold text-text-subtle">
              <Sparkles className="h-3.5 w-3.5 text-violet-500" aria-hidden="true" />
              {copy.xpLabel(state.xp, state.xpProximo)}
            </p>

            <div
              role="progressbar"
              aria-label={copy.xpProgressLabel}
              aria-valuemin={0}
              aria-valuemax={state.xpProximo}
              aria-valuenow={Math.min(state.xp, state.xpProximo)}
              className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-muted"
            >
              <div
                className="h-full w-[var(--cronicas-xp)] rounded-full bg-violet-500 motion-safe:transition-[width] motion-safe:duration-500"
                style={{ "--cronicas-xp": `${xpPercent}%` }}
              />
            </div>
          </div>

          <div
            data-testid="cronicas-hp"
            className="rounded-xl border border-border/60 bg-muted/20 p-2.5"
          >
            <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
              <span className="flex items-center gap-1 text-text-subtle">
                <Heart className="h-3.5 w-3.5 text-rose-500" aria-hidden="true" />
                {copy.hpLabel}
              </span>

              <span className="tabular-nums text-foreground">
                {copy.hpValue(state.hp, state.hpMax)}
              </span>
            </div>

            <div
              role="progressbar"
              aria-label={copy.hpProgressLabel}
              aria-valuemin={0}
              aria-valuemax={state.hpMax}
              aria-valuenow={state.hp}
              className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-muted"
            >
              <div
                className="h-full w-[var(--cronicas-hp)] rounded-full bg-rose-500 motion-safe:transition-[width] motion-safe:duration-300"
                style={{ "--cronicas-hp": `${hpPercent}%` }}
              />
            </div>
          </div>

          <div
            data-testid="cronicas-mp"
            className="rounded-xl border border-border/60 bg-muted/20 p-2.5"
          >
            <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
              <span className="flex items-center gap-1 text-text-subtle">
                <Droplet className="h-3.5 w-3.5 text-cyan-500" aria-hidden="true" />
                {copy.mpLabel}
              </span>

              <span className="tabular-nums text-foreground">
                {copy.mpValue(state.mp, state.mpMax)}
              </span>
            </div>

            <div
              role="progressbar"
              aria-label={copy.mpProgressLabel}
              aria-valuemin={0}
              aria-valuemax={state.mpMax}
              aria-valuenow={state.mp}
              className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-muted"
            >
              <div
                className="h-full w-[var(--cronicas-mp)] rounded-full bg-cyan-500 motion-safe:transition-[width] motion-safe:duration-300"
                style={{ "--cronicas-mp": `${mpPercent}%` }}
              />
            </div>
          </div>
        </div>

        {state.veneno ? (
          <p
            data-testid="cronicas-veneno-hero"
            className="rounded-xl border border-violet-500/40 bg-violet-500/10 px-3 py-2 text-xs font-semibold text-violet-800 dark:text-violet-200"
          >
            {copy.poisonActive(state.veneno.turnos, state.veneno.dano)}
          </p>
        ) : null}

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <div
            data-testid="cronicas-ataque"
            className="rounded-xl border border-border/60 bg-muted/20 px-3 py-2"
          >
            <p className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-text-subtle">
              <Swords className="h-3 w-3 text-rose-500" aria-hidden="true" />
              {copy.statAtaque}
            </p>

            <p className="text-lg font-black tabular-nums text-foreground">
              {copy.statValue(state.ataque)}
            </p>
          </div>

          <div
            data-testid="cronicas-defesa"
            className="rounded-xl border border-border/60 bg-muted/20 px-3 py-2"
          >
            <p className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-text-subtle">
              <Shield className="h-3 w-3 text-sky-500" aria-hidden="true" />
              {copy.statDefesa}
            </p>

            <p className="text-lg font-black tabular-nums text-foreground">
              {copy.statValue(state.defesa)}
            </p>
          </div>

          <div
            data-testid="cronicas-critico"
            className="rounded-xl border border-border/60 bg-muted/20 px-3 py-2"
          >
            <p className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-text-subtle">
              <Target className="h-3 w-3 text-amber-500" aria-hidden="true" />
              {copy.statCritico}
            </p>

            <p className="text-lg font-black tabular-nums text-foreground">
              {copy.percentValue(state.criticoPercent)}
            </p>
          </div>

          <div
            data-testid="cronicas-esquiva"
            className="rounded-xl border border-border/60 bg-muted/20 px-3 py-2"
          >
            <p className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-text-subtle">
              <Zap className="h-3 w-3 text-emerald-500" aria-hidden="true" />
              {copy.statEsquiva}
            </p>

            <p className="text-lg font-black tabular-nums text-foreground">
              {copy.percentValue(state.esquivaPercent)}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {ATRIBUTOS.map((atributo) => {
            const pending = pendingAction === `atributo:${atributo}`;
            return (
              <div
                key={atributo}
                className="flex items-center justify-between gap-2 rounded-xl border border-border/60 bg-muted/20 px-2.5 py-2"
              >
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-text-subtle">
                    {copy.attributes[atributo]}
                  </p>

                  <p className="text-base font-black tabular-nums text-foreground">
                    {state.atributos[atributo]}
                  </p>
                </div>
                {state.pontosAtributo > 0 ? (
                  <button
                    type="button"
                    data-testid={`cronicas-atributo-${atributo}`}
                    aria-label={copy.addPoint(copy.attributes[atributo])}
                    disabled={busy}
                    onClick={() => {
                      playSound("click");
                      onSpendAttribute(atributo);
                    }}
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-primary/40 bg-primary/10 text-base font-black text-primary transition-transform active:scale-95 disabled:opacity-50 motion-safe:hover:scale-105"
                  >
                    {pending ? "…" : "+"}
                  </button>
                ) : null}
              </div>
            );
          })}
        </div>

        {state.pontosAtributo > 0 ? (
          <p className="rounded-lg border border-primary/30 bg-primary/5 px-2.5 py-1.5 text-xs">
            <span className="font-bold text-primary">
              {copy.pointsAvailable(state.pontosAtributo)}
            </span>{" "}
            <span className="text-text-subtle">{copy.pointsHint}</span>
          </p>
        ) : null}
      </section>

      {ultimoTexto ? (
        <p
          role="status"
          data-testid="cronicas-ultimo-evento"
          className="rounded-xl border border-border/60 bg-muted/30 px-3 py-2 text-xs text-text-subtle"
        >
          {ultimoTexto}
        </p>
      ) : null}

      {state.expedicao ? (
        <CronicasCombat
          expedicao={state.expedicao}
          classe={state.classe}
          heroiHp={state.hp}
          heroiHpMax={state.hpMax}
          veneno={state.veneno}
          mp={state.mp}
          habilidade={habilidadeAtual}
          consumiveis={consumiveis}
          log={state.log}
          pendingAction={pendingAction}
          onAction={onAction}
          onSound={playSound}
        />
      ) : (
        <CronicasHub
          state={state}
          pendingAction={pendingAction}
          onStartExpedition={onStartExpedition}
          onRest={onRest}
          onEquip={onEquip}
          onUnequip={onUnequip}
          onBuy={onBuy}
          onCraft={onCraft}
          onClaimMission={onClaimMission}
          onClaimAchievement={onClaimAchievement}
          onClaimDaily={onClaimDaily}
          onSound={playSound}
        />
      )}

      <footer className="px-1 pb-2 text-center text-[11px] text-text-subtle">{copy.credits}</footer>
    </section>
  );
}
