import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  ChevronLeft,
  Eye,
  Hand,
  Heart,
  Music,
  Play,
  RotateCcw,
  Share2,
  Sparkles,
  Timer,
  Trophy,
  Volume2,
  VolumeX,
} from "lucide-react";

import { createEcoSound } from "../../../lib/games/eco-sound.js";
import {
  accuracyOfEco,
  idleEco,
  pressEco,
  resultOfEco,
  startEco,
  tickEco,
} from "../../../lib/games/eco.js";
import { cn } from "../../../lib/utils.js";
import { useMessages } from "../../../messages/messages-context.js";
import type { EcoEvent } from "../../../types/domain/games/eco-event.js";
import type { EcoPad } from "../../../types/domain/games/eco-pad.js";
import type { EcoProps } from "../../../types/domain/games/eco-props.js";
import type { EcoRng } from "../../../types/domain/games/eco-rng.js";
import type { EcoState } from "../../../types/domain/games/eco-state.js";
import { AppLink } from "../../../ui/app-link.js";
import { Button } from "../../../ui/button.js";

const PAD_ORDER: readonly EcoPad[] = [0, 1, 2, 3];
const PAD_KEYS = ["1", "2", "3", "4"] as const;
const KEY_TO_PAD: Record<string, EcoPad> = { "1": 0, "2": 1, "3": 2, "4": 3 };
const PAD_TONES: Record<EcoPad, string> = {
  0: "border-rose-700 bg-rose-500",
  1: "border-amber-600 bg-amber-400",
  2: "border-emerald-700 bg-emerald-500",
  3: "border-sky-700 bg-sky-500",
};
const PAD_ACTIVE: Record<EcoPad, string> = {
  0: "scale-[1.03] brightness-125 ring-4 ring-rose-200 shadow-[0_0_32px_rgba(244,63,94,0.55)]",
  1: "scale-[1.03] brightness-125 ring-4 ring-amber-200 shadow-[0_0_32px_rgba(245,158,11,0.55)]",
  2: "scale-[1.03] brightness-125 ring-4 ring-emerald-200 shadow-[0_0_32px_rgba(16,185,129,0.55)]",
  3: "scale-[1.03] brightness-125 ring-4 ring-sky-200 shadow-[0_0_32px_rgba(14,165,233,0.55)]",
};

/**
 * Eco: memorize a sequência de luzes e sons e repita nos quatro pads.
 *
 * O motor puro mora em lib/games/eco.ts; a view cuida de rAF, teclado, sons, brilho dos pads,
 * vidas, resumo final, recompensa diária e da devolução das faíscas perdidas por erro ao cofre.
 */
export function Eco({
  loading,
  loadError,
  onRetryLoad,
  goal,
  rewardLabel,
  lossPerMistakeLabel,
  bestScore,
  soundEnabled,
  reward,
  recordBonusLabel,
  loss,
  loginHref,
  backHref,
  onToggleSound,
  onRunStarted,
  onRunFinished,
  onRetryReward,
}: EcoProps) {
  const messages = useMessages().eco;
  const [state, setState] = useState<EcoState>(() => idleEco());
  const stateRef = useRef(state);
  const rngRef = useRef<EcoRng>(Math.random);
  const sound = useMemo(() => createEcoSound(), []);
  const soundEnabledRef = useRef(soundEnabled);
  const callbacksRef = useRef({ onRunStarted, onRunFinished });
  const finishReportedRef = useRef(false);
  const bestAtStartRef = useRef(bestScore);
  const [litPad, setLitPad] = useState<EcoPad | null>(null);
  const litTimeoutRef = useRef<number | null>(null);
  const [wrongPad, setWrongPad] = useState<EcoPad | null>(null);
  const [shaking, setShaking] = useState(false);
  const wrongTimeoutRef = useRef<number | null>(null);
  const wrongDimTimeoutRef = useRef<number | null>(null);
  const [gain, setGain] = useState<{ id: number; points: number } | null>(null);
  const gainIdRef = useRef(1);
  const gainTimeoutRef = useRef<number | null>(null);
  const [starting, setStarting] = useState(false);
  const startingRef = useRef(false);
  const [startError, setStartError] = useState(false);
  const [shareStatus, setShareStatus] = useState<"idle" | "copied" | "shared" | "error">("idle");

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    callbacksRef.current = { onRunStarted, onRunFinished };
  }, [onRunStarted, onRunFinished]);

  useEffect(() => {
    const timeouts = [litTimeoutRef, wrongTimeoutRef, wrongDimTimeoutRef, gainTimeoutRef];
    return () => {
      for (const ref of timeouts) {
        if (ref.current !== null) window.clearTimeout(ref.current);
      }
    };
  }, []);

  const clearTimers = useCallback(() => {
    if (litTimeoutRef.current !== null) {
      window.clearTimeout(litTimeoutRef.current);
      litTimeoutRef.current = null;
    }
    if (wrongTimeoutRef.current !== null) {
      window.clearTimeout(wrongTimeoutRef.current);
      wrongTimeoutRef.current = null;
    }
    if (wrongDimTimeoutRef.current !== null) {
      window.clearTimeout(wrongDimTimeoutRef.current);
      wrongDimTimeoutRef.current = null;
    }
    if (gainTimeoutRef.current !== null) {
      window.clearTimeout(gainTimeoutRef.current);
      gainTimeoutRef.current = null;
    }
  }, []);

  const flashPad = useCallback((pad: EcoPad, durationMs: number) => {
    if (litTimeoutRef.current !== null) window.clearTimeout(litTimeoutRef.current);
    setLitPad(pad);
    litTimeoutRef.current = window.setTimeout(
      () => {
        litTimeoutRef.current = null;
        setLitPad(null);
      },
      Math.max(50, durationMs),
    );
  }, []);

  const handleEvents = useCallback(
    (events: EcoEvent[]) => {
      for (const event of events) {
        if (event.type === "show") {
          flashPad(event.pad, event.durationMs);
          if (soundEnabledRef.current) sound.pad(event.pad, event.durationMs);
        } else if (event.type === "turn") {
          if (soundEnabledRef.current) sound.turn();
        } else if (event.type === "correct") {
          flashPad(event.pad, 190);
          if (soundEnabledRef.current) sound.pad(event.pad, 200);
        } else if (event.type === "wrong") {
          flashPad(event.pad, 200);
          setWrongPad(event.pad);
          setShaking(true);
          if (wrongTimeoutRef.current !== null) window.clearTimeout(wrongTimeoutRef.current);
          wrongTimeoutRef.current = window.setTimeout(() => {
            wrongTimeoutRef.current = null;
            setWrongPad(null);
          }, 360);
          if (wrongDimTimeoutRef.current !== null) window.clearTimeout(wrongDimTimeoutRef.current);
          wrongDimTimeoutRef.current = window.setTimeout(() => {
            wrongDimTimeoutRef.current = null;
            setShaking(false);
          }, 340);
          if (soundEnabledRef.current) {
            sound.pad(event.pad, 160);
            sound.wrong();
          }
        } else if (event.type === "level_complete") {
          setGain({ id: gainIdRef.current++, points: event.points });
          if (gainTimeoutRef.current !== null) window.clearTimeout(gainTimeoutRef.current);
          gainTimeoutRef.current = window.setTimeout(() => {
            gainTimeoutRef.current = null;
            setGain(null);
          }, 820);
          if (soundEnabledRef.current) sound.level();
        } else if (event.type === "finish") {
          if (soundEnabledRef.current) sound.finish();
        }
      }
    },
    [flashPad, sound],
  );

  const applyResult = useCallback(
    (result: { state: EcoState; events: EcoEvent[] }) => {
      const previous = stateRef.current;
      stateRef.current = result.state;
      setState(result.state);
      handleEvents(result.events);
      if (
        result.state.status === "finished" &&
        previous.status !== "finished" &&
        !finishReportedRef.current
      ) {
        finishReportedRef.current = true;
        callbacksRef.current.onRunFinished(resultOfEco(result.state));
      }
    },
    [handleEvents],
  );

  useEffect(() => {
    if (state.status !== "playing") return;
    let frame = 0;
    const loop = () => {
      const now = performance.now();
      const result = tickEco(stateRef.current, now, rngRef.current);
      if (result.state !== stateRef.current) {
        applyResult(result);
      }
      if (stateRef.current.status === "playing") {
        frame = window.requestAnimationFrame(loop);
      }
    };
    frame = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(frame);
  }, [state.status, applyResult]);

  const startRun = useCallback(() => {
    if (startingRef.current) return;
    const launch = () => {
      clearTimers();
      setLitPad(null);
      setWrongPad(null);
      setShaking(false);
      setGain(null);
      setShareStatus("idle");
      finishReportedRef.current = false;
      bestAtStartRef.current = bestScore;
      if (soundEnabledRef.current) sound.start();
      const now = performance.now();
      rngRef.current = Math.random;
      const next = startEco(now, rngRef.current);
      stateRef.current = next;
      setState(next);
    };
    const begin = callbacksRef.current.onRunStarted();
    if (begin && typeof begin.then === "function") {
      startingRef.current = true;
      setStarting(true);
      setStartError(false);
      void begin
        .then(() => {
          startingRef.current = false;
          setStarting(false);
          launch();
        })
        .catch(() => {
          startingRef.current = false;
          setStarting(false);
          setStartError(true);
        });
      return;
    }
    setStartError(false);
    launch();
  }, [bestScore, clearTimers, sound]);

  const shareRun = useCallback(async () => {
    const text = messages.shareText(stateRef.current.score);
    try {
      if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
        await navigator.share({ title: messages.title, text });
        setShareStatus("shared");
      } else if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        setShareStatus("copied");
      } else {
        setShareStatus("error");
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        setShareStatus("idle");
        return;
      }
      setShareStatus("error");
    }
  }, [messages]);

  const pressPad = useCallback(
    (pad: EcoPad) => {
      const current = stateRef.current;
      if (current.status !== "playing" || current.phase !== "input") return;
      const now = performance.now();
      applyResult(pressEco(current, pad, now, rngRef.current));
    },
    [applyResult],
  );

  useEffect(() => {
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)
      ) {
        return;
      }
      const pad = KEY_TO_PAD[event.key];
      if (pad === undefined) return;
      event.preventDefault();
      pressPad(pad);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [pressPad]);

  const elapsedMs =
    state.status === "playing"
      ? state.lastTickAt - state.startedAt
      : state.status === "finished"
        ? state.finishedAt - state.startedAt
        : 0;
  const elapsedSeconds = Math.max(0, Math.floor(elapsedMs / 1_000));
  const elapsedLabel = `${Math.floor(elapsedSeconds / 60)}:${String(elapsedSeconds % 60).padStart(2, "0")}`;
  const shownBest = Math.max(bestScore, state.score);
  const isNewRecord =
    state.status === "finished" && state.score > 0 && state.score > bestAtStartRef.current;
  const accuracy = accuracyOfEco(state);
  const missing = Math.max(0, goal - state.score);
  const canPress = state.status === "playing" && state.phase === "input";

  return (
    <section
      className="surface-card mx-auto w-full max-w-2xl p-4 sm:p-6"
      aria-labelledby="eco-title"
    >
      {backHref ? (
        <AppLink
          href={backHref}
          className="mb-3 inline-flex items-center gap-1 text-xs font-semibold text-primary underline-offset-2 hover:underline"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          {messages.backToHub}
        </AppLink>
      ) : null}

      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-primary">
            <Sparkles className="h-3.5 w-3.5" />
            {messages.kicker}
          </p>

          <h1
            id="eco-title"
            className="mt-1 flex items-center gap-2 text-2xl font-black sm:text-3xl"
          >
            <Music className="h-6 w-6 text-primary" />
            {messages.title}
          </h1>

          <p className="mt-1 max-w-lg text-sm text-muted-foreground">{messages.subtitle}</p>
        </div>

        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1.5 rounded-full border border-border/60 bg-muted/40 px-3 py-1.5 text-xs font-semibold text-foreground">
            <Sparkles className="h-3.5 w-3.5 text-amber-500" />
            {messages.rewardToday(rewardLabel)}
          </span>

          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label={soundEnabled ? messages.soundOn : messages.soundOff}
            title={soundEnabled ? messages.soundOn : messages.soundOff}
            aria-pressed={soundEnabled}
            onClick={onToggleSound}
            data-testid="eco-sound"
          >
            {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </Button>
        </div>
      </header>

      {loading ? (
        <p className="mt-6 text-sm text-muted-foreground" role="status">
          {messages.loading}
        </p>
      ) : null}

      {loadError ? (
        <div className="mt-6 space-y-3">
          <p className="text-sm text-destructive" role="alert">
            {messages.loadError}
          </p>

          <Button type="button" variant="outline" onClick={onRetryLoad}>
            {messages.retry}
          </Button>
        </div>
      ) : null}

      {!loading && !loadError ? (
        <>
          <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-border/60 bg-muted/30 px-4 py-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                {messages.score}
              </p>

              <p className="text-2xl font-black tabular-nums" data-testid="eco-score">
                {state.score}
              </p>
            </div>

            <div className="text-center">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                {messages.level(state.level)}
              </p>

              <div
                className="mt-0.5 flex items-center justify-center gap-0.5"
                data-testid="eco-lives"
                data-lives={state.lives}
                aria-label={messages.livesLabel(state.lives)}
              >
                {[0, 1, 2].map((index) => (
                  <Heart
                    key={index}
                    aria-hidden="true"
                    className={cn(
                      "h-4 w-4",
                      index < state.lives
                        ? "fill-rose-500 text-rose-500"
                        : "text-muted-foreground/35",
                    )}
                  />
                ))}
              </div>
            </div>

            <div className="text-right">
              <p className="flex items-center justify-end gap-1 text-xs font-semibold tabular-nums text-foreground">
                <Timer className="h-3.5 w-3.5 text-primary" />

                <span data-testid="eco-time">{messages.time(elapsedLabel)}</span>
              </p>

              <p className="mt-0.5 text-xs text-muted-foreground" data-testid="eco-best">
                {shownBest > 0 ? messages.best(shownBest) : messages.noBest}
              </p>
            </div>
          </div>

          <div className="mt-3 flex min-h-7 items-center justify-center">
            {state.status === "playing" ? (
              <span
                data-testid="eco-status"
                data-phase={state.phase}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-bold",
                  state.phase === "show"
                    ? "bg-sky-500/15 text-sky-700 dark:text-sky-300"
                    : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
                )}
              >
                {state.phase === "show" ? (
                  <>
                    <Eye className="h-4 w-4" />
                    {messages.observe}
                  </>
                ) : (
                  <>
                    <Hand className="h-4 w-4" />
                    {messages.yourTurn} {messages.progress(state.inputIndex, state.sequence.length)}
                  </>
                )}
              </span>
            ) : null}
          </div>

          <div className="relative mx-auto mt-1 w-full max-w-[500px]">
            <div
              className={cn(
                "relative grid aspect-square w-full grid-cols-2 grid-rows-2 gap-3 sm:gap-4",
                shaking && "animate-shake",
              )}
              data-testid="eco-board"
              data-phase={state.status === "playing" ? state.phase : state.status}
              role="group"
              aria-label={messages.boardLabel}
            >
              {PAD_ORDER.map((pad) => (
                <button
                  key={pad}
                  type="button"
                  data-testid={`eco-pad-${pad}`}
                  data-pad={pad}
                  data-active={litPad === pad ? "true" : "false"}
                  aria-label={messages.padLabel(pad + 1, messages.padNames[pad] ?? "")}
                  disabled={!canPress}
                  onClick={() => pressPad(pad)}
                  className={cn(
                    "relative grid place-items-center overflow-hidden rounded-3xl border-b-8 shadow-md outline-none transition-all duration-100 focus-visible:ring-2 focus-visible:ring-ring",
                    PAD_TONES[pad],
                    litPad === pad
                      ? PAD_ACTIVE[pad]
                      : canPress
                        ? "hover:brightness-110 active:scale-[0.98]"
                        : "opacity-60 saturate-75",
                    wrongPad === pad && "ring-4 ring-destructive",
                  )}
                >
                  <span
                    className={cn(
                      "pointer-events-none absolute right-3 top-3 rounded-md bg-black/25 px-1.5 py-0.5 text-[11px] font-bold text-white",
                      !canPress && "opacity-0",
                    )}
                  >
                    {PAD_KEYS[pad]}
                  </span>

                  <span className="pointer-events-none text-lg font-black text-white/90 drop-shadow-sm">
                    {messages.padNames[pad]}
                  </span>
                </button>
              ))}

              {gain ? (
                <span
                  key={gain.id}
                  data-testid="eco-gain"
                  className="eco-gain pointer-events-none absolute left-1/2 top-1/2 z-20 rounded-full bg-background/95 px-4 py-2 text-lg font-black text-emerald-600 shadow-lg dark:text-emerald-400"
                >
                  {messages.scoreFloat(gain.points)}
                </span>
              ) : null}

              {state.status === "idle" ? (
                <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2.5 rounded-3xl bg-background/85 p-5 text-center backdrop-blur-sm">
                  <span className="grid h-14 w-14 place-items-center rounded-full bg-primary/15 text-primary">
                    <Music className="h-7 w-7" />
                  </span>

                  <h2 className="text-xl font-bold">{messages.startTitle}</h2>

                  <p className="max-w-sm text-sm text-muted-foreground">
                    {messages.startDescription(lossPerMistakeLabel)}
                  </p>

                  <p className="max-w-sm text-[11px] text-muted-foreground">
                    {messages.keyboardHint}
                  </p>

                  <Button
                    type="button"
                    size="lg"
                    className="mt-1 gap-2"
                    disabled={starting}
                    onClick={startRun}
                    data-testid="eco-start"
                  >
                    <Play className="h-4 w-4" />
                    {starting ? messages.starting : messages.startButton}
                  </Button>

                  {startError ? (
                    <p role="alert" className="max-w-xs text-xs text-destructive">
                      {messages.startError}
                    </p>
                  ) : null}
                </div>
              ) : null}

              {state.status === "finished" ? (
                <div
                  className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-1.5 overflow-y-auto rounded-3xl bg-background/92 p-3 text-center backdrop-blur-sm sm:p-5"
                  data-testid="eco-finish"
                >
                  <p className="text-[11px] font-bold uppercase tracking-widest text-primary">
                    {messages.finishTitle}
                  </p>

                  <p
                    className="text-4xl font-black leading-none tabular-nums"
                    data-testid="eco-final-score"
                  >
                    {state.score}
                  </p>

                  <p className="text-xs text-muted-foreground">
                    {messages.finalScore(state.score, goal)}
                  </p>
                  {isNewRecord ? (
                    <p className="flex items-center gap-1 text-xs font-bold text-amber-500">
                      <Trophy className="h-3.5 w-3.5" />
                      {messages.newRecord}
                    </p>
                  ) : null}

                  <dl className="mt-1 grid grid-cols-4 gap-x-3 gap-y-1 text-[11px]">
                    <div>
                      <dt className="text-muted-foreground">{messages.completedLevels}</dt>

                      <dd className="font-semibold">{state.completedLevels}</dd>
                    </div>

                    <div>
                      <dt className="text-muted-foreground">{messages.accuracy}</dt>

                      <dd className="font-semibold">{messages.accuracyValue(accuracy)}</dd>
                    </div>

                    <div>
                      <dt className="text-muted-foreground">{messages.mistakes}</dt>

                      <dd className="font-semibold">{state.mistakes}</dd>
                    </div>

                    <div>
                      <dt className="text-muted-foreground">{messages.bestLabel}</dt>

                      <dd className="font-semibold tabular-nums">{shownBest}</dd>
                    </div>
                  </dl>

                  <div
                    className="mt-1 w-full max-w-xs space-y-0.5 rounded-lg border border-border/60 bg-muted/40 px-3 py-1.5 text-[11px] leading-snug"
                    data-testid="eco-reward"
                    data-reward-status={reward}
                  >
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      {messages.rewardTitle}
                    </p>
                    {reward === "pending" ? <p role="status">{messages.rewardPending}</p> : null}
                    {reward === "error" ? (
                      <div className="flex flex-wrap items-center justify-center gap-2">
                        <p role="alert" className="text-destructive">
                          {messages.rewardError}
                        </p>

                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={onRetryReward}
                          data-testid="eco-reward-retry"
                        >
                          {messages.rewardRetry}
                        </Button>
                      </div>
                    ) : null}
                    {reward === "login" ? (
                      <p>
                        {messages.rewardLogin}{" "}
                        <AppLink href={loginHref} className="font-semibold text-primary underline">
                          {messages.rewardLoginAction}
                        </AppLink>
                      </p>
                    ) : null}
                    {reward === "granted" ? (
                      <p
                        role="status"
                        className="font-semibold text-emerald-600 dark:text-emerald-400"
                      >
                        {messages.rewardGranted(rewardLabel)}
                      </p>
                    ) : null}
                    {reward === "already_claimed" ? <p>{messages.rewardAlready}</p> : null}
                    {reward === "below_goal" ? (
                      <p>{messages.rewardBelowGoal(missing, goal)}</p>
                    ) : null}
                    {reward === "ineligible" ? <p>{messages.rewardIneligible}</p> : null}
                    {reward === "idle" ? <p>{messages.goal(goal)}</p> : null}
                    {recordBonusLabel ? (
                      <p
                        role="status"
                        data-testid="eco-record-bonus"
                        className="font-semibold text-amber-600 dark:text-amber-400"
                      >
                        {messages.recordBonus(recordBonusLabel)}
                      </p>
                    ) : null}

                    {reward !== "login" ? (
                      <div
                        className="border-t border-border/50 pt-0.5"
                        data-testid="eco-loss"
                        data-loss-status={loss.status}
                      >
                        {loss.status === "idle" ? <p>{messages.lossNone}</p> : null}
                        {loss.status === "pending" ? (
                          <p role="status">{messages.lossPending}</p>
                        ) : null}
                        {loss.status === "charged" ? (
                          <p className="font-semibold text-destructive">
                            {messages.lossCharged(loss.amountLabel)}
                          </p>
                        ) : null}
                        {loss.status === "empty" ? <p>{messages.lossEmpty}</p> : null}
                        {loss.status === "waived" ? (
                          <p className="font-semibold text-emerald-600 dark:text-emerald-400">
                            {messages.lossWaived}
                          </p>
                        ) : null}
                        {loss.status === "error" ? <p role="alert">{messages.lossError}</p> : null}
                      </div>
                    ) : null}
                  </div>

                  <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
                    <Button
                      type="button"
                      className="gap-2"
                      onClick={startRun}
                      data-testid="eco-again"
                    >
                      <RotateCcw className="h-4 w-4" />
                      {messages.playAgain}
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      className="gap-2"
                      onClick={() => void shareRun()}
                      data-testid="eco-share"
                    >
                      <Share2 className="h-4 w-4" />
                      {messages.shareButton}
                    </Button>
                  </div>

                  {shareStatus !== "idle" ? (
                    <p
                      aria-live="polite"
                      className="text-[10px] text-muted-foreground"
                      data-testid="eco-share-status"
                    >
                      {shareStatus === "copied"
                        ? messages.shareCopied
                        : shareStatus === "shared"
                          ? messages.shareShared
                          : messages.shareError}
                    </p>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>
        </>
      ) : null}
    </section>
  );
}
