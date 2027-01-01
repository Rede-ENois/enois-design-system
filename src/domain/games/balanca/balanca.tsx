import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  ChevronLeft,
  Heart,
  Play,
  RotateCcw,
  Scale,
  Share2,
  Sparkles,
  Square,
  Timer,
  Trophy,
  Volume2,
  VolumeX,
} from "lucide-react";

import { createBalancaSound } from "../../../lib/games/balanca-sound.js";
import {
  BALANCA_DURATION_MS,
  BALANCA_FALL_MS,
  BALANCA_FULCRUM_LIMIT,
  BALANCA_MAX_MISTAKES,
  balanceTorque,
  finishBalanca,
  idleBalanca,
  nudgeFulcrum,
  resultOfBalanca,
  setFulcrum,
  startBalanca,
  tickBalanca,
} from "../../../lib/games/balanca.js";
import { cn } from "../../../lib/utils.js";
import { useMessages } from "../../../messages/messages-context.js";
import type { BalancaEvent } from "../../../types/domain/games/balanca-event.js";
import type { BalancaProps } from "../../../types/domain/games/balanca-props.js";
import type { BalancaRng } from "../../../types/domain/games/balanca-rng.js";
import type { BalancaState } from "../../../types/domain/games/balanca-state.js";
import { AppLink } from "../../../ui/app-link.js";
import { Button } from "../../../ui/button.js";

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * Balança: pesos caem sobre a tábua; arraste na tábua (ou use setas/A/D) para mover o apoio e
 * manter o torque perto de zero. Cada peso equilibrado por 1,8 s vale 50 pontos; passar do limite
 * desanda a tábua, derruba os pesos e custa uma vida (até 3) e 1 faísca. A partida dura 60 s.
 */
export function Balanca({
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
}: BalancaProps) {
  const messages = useMessages().balanca;
  const [state, setState] = useState<BalancaState>(() => idleBalanca());
  const stateRef = useRef(state);
  const rngRef = useRef<BalancaRng>(Math.random);
  const sound = useMemo(() => createBalancaSound(), []);
  const soundEnabledRef = useRef(soundEnabled);
  const callbacksRef = useRef({ onRunStarted, onRunFinished });
  const finishReportedRef = useRef(false);
  const bestAtStartRef = useRef(bestScore);
  const keysRef = useRef<Set<string>>(new Set());
  const [floats, setFloats] = useState<
    Array<{ id: number; kind: "settle" | "tip"; x: number; y: number; points: number }>
  >([]);
  const floatIdRef = useRef(1);
  const timeoutIdsRef = useRef<Set<number>>(new Set());
  const [flash, setFlash] = useState<{ kind: "good" | "bad"; id: number } | null>(null);
  const flashIdRef = useRef(1);
  const flashTimeoutRef = useRef<number | null>(null);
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
    const timeouts = timeoutIdsRef.current;
    return () => {
      for (const timeoutId of timeouts) window.clearTimeout(timeoutId);
      timeouts.clear();
      if (flashTimeoutRef.current !== null) window.clearTimeout(flashTimeoutRef.current);
    };
  }, []);

  const handleEvents = useCallback(
    (events: BalancaEvent[]) => {
      if (events.length === 0) return;
      const created: Array<{
        id: number;
        kind: "settle" | "tip";
        x: number;
        y: number;
        points: number;
      }> = [];
      for (const event of events) {
        if (event.type === "spawn") {
          if (soundEnabledRef.current) sound.drop();
        } else if (event.type === "settle") {
          if (soundEnabledRef.current) sound.settle();
          created.push({
            id: floatIdRef.current++,
            kind: "settle",
            x: 50 + event.x * 50,
            y: 54,
            points: event.points,
          });
          setFlash({ kind: "good", id: flashIdRef.current++ });
        } else if (event.type === "tip") {
          if (soundEnabledRef.current) sound.tip();
          created.push({ id: floatIdRef.current++, kind: "tip", x: 50, y: 54, points: 0 });
          setFlash({ kind: "bad", id: flashIdRef.current++ });
        } else if (event.type === "finish") {
          if (soundEnabledRef.current) sound.finish();
        }
      }
      if (flashTimeoutRef.current !== null) window.clearTimeout(flashTimeoutRef.current);
      flashTimeoutRef.current = window.setTimeout(() => {
        flashTimeoutRef.current = null;
        setFlash(null);
      }, 360);
      if (created.length === 0) return;
      setFloats((previous) => [...previous.slice(-4), ...created]);
      for (const item of created) {
        const timeoutId = window.setTimeout(() => {
          timeoutIdsRef.current.delete(timeoutId);
          setFloats((previous) => previous.filter((float) => float.id !== item.id));
        }, 720);
        timeoutIdsRef.current.add(timeoutId);
      }
    },
    [sound],
  );

  const applyResult = useCallback(
    (result: { state: BalancaState; events: BalancaEvent[] }) => {
      const previous = stateRef.current;
      if (result.state === previous && result.events.length === 0) return;
      stateRef.current = result.state;
      setState(result.state);
      handleEvents(result.events);
      if (
        result.state.status === "finished" &&
        previous.status !== "finished" &&
        !finishReportedRef.current
      ) {
        finishReportedRef.current = true;
        callbacksRef.current.onRunFinished(resultOfBalanca(result.state));
      }
    },
    [handleEvents],
  );

  useEffect(() => {
    if (state.status !== "playing") return;
    let frame = 0;
    const loop = () => {
      const now = performance.now();
      let current = stateRef.current;
      const left =
        keysRef.current.has("ArrowLeft") || keysRef.current.has("a") || keysRef.current.has("A");
      const right =
        keysRef.current.has("ArrowRight") || keysRef.current.has("d") || keysRef.current.has("D");
      const direction: -1 | 0 | 1 = left && !right ? -1 : right && !left ? 1 : 0;
      if (direction !== 0) {
        current = nudgeFulcrum(current, direction, clamp(now - current.lastTickAt, 0, 100));
      }
      const result = tickBalanca(current, now, rngRef.current);
      if (result.state !== stateRef.current || result.events.length > 0) applyResult(result);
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
      for (const timeoutId of timeoutIdsRef.current) window.clearTimeout(timeoutId);
      timeoutIdsRef.current.clear();
      if (flashTimeoutRef.current !== null) {
        window.clearTimeout(flashTimeoutRef.current);
        flashTimeoutRef.current = null;
      }
      setFloats([]);
      setFlash(null);
      setShareStatus("idle");
      keysRef.current.clear();
      finishReportedRef.current = false;
      bestAtStartRef.current = bestScore;
      if (soundEnabledRef.current) sound.start();
      const now = performance.now();
      rngRef.current = Math.random;
      const next = startBalanca(now, rngRef.current);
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
  }, [bestScore, sound]);

  const moveFulcrumToPointer = useCallback((clientX: number, target: HTMLElement) => {
    if (stateRef.current.status !== "playing") return;
    const rect = target.getBoundingClientRect();
    if (rect.width <= 0) return;
    const normalized = ((clientX - rect.left) / rect.width) * 2 - 1;
    const next = setFulcrum(stateRef.current, normalized * BALANCA_FULCRUM_LIMIT);
    if (next !== stateRef.current) {
      stateRef.current = next;
      setState(next);
    }
  }, []);

  const finishRun = useCallback(() => {
    if (stateRef.current.status !== "playing") return;
    const now = performance.now();
    applyResult(finishBalanca(stateRef.current, now));
  }, [applyResult]);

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

  useEffect(() => {
    const keys = keysRef.current;
    const isFulcrumKey = (key: string) =>
      key === "ArrowLeft" ||
      key === "ArrowRight" ||
      key === "a" ||
      key === "A" ||
      key === "d" ||
      key === "D";
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)
      ) {
        return;
      }
      if (!isFulcrumKey(event.key) || stateRef.current.status !== "playing") return;
      event.preventDefault();
      keys.add(event.key);
    };
    const onKeyUp = (event: globalThis.KeyboardEvent) => {
      keys.delete(event.key);
    };
    const onBlur = () => keys.clear();
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      keys.clear();
    };
  }, []);

  const elapsedMs =
    state.status === "playing"
      ? Math.min(BALANCA_DURATION_MS, Math.max(0, state.lastTickAt - state.startedAt))
      : state.status === "finished"
        ? Math.min(BALANCA_DURATION_MS, Math.max(0, state.finishedAt - state.startedAt))
        : 0;
  const elapsedSeconds = Math.max(0, Math.floor(elapsedMs / 1_000));
  const elapsedLabel = `${Math.floor(elapsedSeconds / 60)}:${String(elapsedSeconds % 60).padStart(2, "0")}`;
  const progressRatio = Math.min(1, elapsedMs / BALANCA_DURATION_MS);
  const shownBest = Math.max(bestScore, state.score);
  const isNewRecord =
    state.status === "finished" && state.score > 0 && state.score > bestAtStartRef.current;
  const missing = Math.max(0, goal - state.score);
  const lives = Math.max(0, BALANCA_MAX_MISTAKES - state.mistakes);
  const playing = state.status === "playing";
  const nowRef = playing ? state.lastTickAt : elapsedMs + state.startedAt;
  const torque = balanceTorque(state.weights, state.fulcrum, nowRef);
  const tilt = clamp(torque * 9, -14, 14);
  const danger = Math.abs(torque) > 0.85;
  const fulcrumPercent = 50 + state.fulcrum * 50;
  const finishHeadline =
    state.finishReason === "time"
      ? messages.finishTime
      : state.finishReason === "mistakes"
        ? messages.finishMistakes
        : messages.finishManual;

  return (
    <section
      className="surface-card mx-auto w-full max-w-2xl p-4 sm:p-6"
      aria-labelledby="balanca-title"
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
            id="balanca-title"
            className="mt-1 flex items-center gap-2 text-2xl font-black sm:text-3xl"
          >
            <Scale className="h-6 w-6 text-primary" />
            {messages.title}
          </h1>

          <p className="mt-1 max-w-lg text-sm text-muted-foreground">{messages.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2">
          {playing ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="gap-1.5"
              onClick={finishRun}
              data-testid="balanca-finish-button"
            >
              <Square className="h-3.5 w-3.5" />
              {messages.finishButton}
            </Button>
          ) : null}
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
            data-testid="balanca-sound"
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
          <div className="mt-4 space-y-2">
            <div className="flex items-center justify-between gap-3 rounded-xl border border-border/60 bg-muted/30 px-4 py-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {messages.score}
                </p>

                <p className="text-2xl font-black tabular-nums" data-testid="balanca-score">
                  {state.score}
                </p>
              </div>

              <div className="min-w-0 text-center">
                <span
                  className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-bold text-primary"
                  data-testid="balanca-settled"
                >
                  <Scale className="h-3 w-3" />
                  {messages.settledLabel(state.settled)}
                </span>
              </div>

              <div className="text-right">
                <p className="flex items-center justify-end gap-1 text-xs font-semibold tabular-nums text-foreground">
                  <Timer className="h-3.5 w-3.5 text-primary" />

                  <span data-testid="balanca-time">{messages.time(elapsedLabel)}</span>
                </p>

                <p className="mt-0.5 text-xs text-muted-foreground" data-testid="balanca-best">
                  {shownBest > 0 ? messages.best(shownBest) : messages.noBest}
                </p>
              </div>
            </div>

            <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted" aria-hidden="true">
              <span
                className="balanca-progress-fill block h-full rounded-full bg-primary"
                style={{ "--balanca-progress": progressRatio.toFixed(3) }}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
              <span className="flex flex-wrap items-center gap-x-2">
                <span>{messages.goalProgress(state.score, goal)}</span>
                {state.score >= goal ? (
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                    {messages.goalReached}
                  </span>
                ) : null}
              </span>

              <span
                className="flex items-center gap-0.5"
                data-testid="balanca-lives"
                data-lives={lives}
                aria-label={messages.livesLabel(lives)}
              >
                {Array.from({ length: BALANCA_MAX_MISTAKES }, (_, index) => (
                  <Heart
                    key={index}
                    aria-hidden="true"
                    className={cn(
                      "h-4 w-4",
                      index < lives ? "fill-rose-500 text-rose-500" : "text-muted-foreground/35",
                    )}
                  />
                ))}
              </span>
            </div>
          </div>

          <div className="relative mx-auto mt-4 w-full max-w-[380px]">
            <div
              role="application"
              tabIndex={0}
              aria-label={messages.arenaLabel}
              data-testid="balanca-arena"
              data-status={state.status}
              data-mistakes={state.mistakes}
              data-settled-count={state.settled}
              data-fulcrum={state.fulcrum.toFixed(3)}
              data-torque={torque.toFixed(3)}
              data-beam-tilt={tilt.toFixed(2)}
              data-danger={danger ? "true" : "false"}
              data-finish-reason={state.finishReason ?? ""}
              onPointerDown={(event) => {
                if (stateRef.current.status !== "playing") return;
                event.currentTarget.setPointerCapture?.(event.pointerId);
                moveFulcrumToPointer(event.clientX, event.currentTarget);
              }}
              onPointerMove={(event) => {
                if (stateRef.current.status !== "playing") return;
                moveFulcrumToPointer(event.clientX, event.currentTarget);
              }}
              className={cn(
                "balanca-arena relative aspect-[5/3] w-full touch-none select-none overflow-hidden rounded-2xl border-2 border-border outline-none focus-visible:ring-2 focus-visible:ring-primary",
                playing && "cursor-pointer",
                flash?.kind === "good" && "balanca-arena-good",
                flash?.kind === "bad" && "balanca-arena-bad",
              )}
            >
              <span aria-hidden="true" className="balanca-sky-glow" />
              <span
                aria-hidden="true"
                className={cn("balanca-beam", danger && "balanca-beam-danger")}
                style={{ "--balanca-tilt": tilt.toFixed(2) }}
              />
              <span
                aria-hidden="true"
                className={cn("balanca-fulcrum", danger && "balanca-fulcrum-danger")}
                style={{ "--balanca-x": `${fulcrumPercent.toFixed(2)}%` }}
              />
              <span aria-hidden="true" className="balanca-floor" />

              {state.weights.map((weight) => {
                const landed = weight.landAt <= nowRef;
                const progress = landed
                  ? 1
                  : clamp((nowRef - (weight.landAt - BALANCA_FALL_MS)) / BALANCA_FALL_MS, 0, 1);
                const yPercent = landed ? 58.5 : -6 + progress * 64.5;
                return (
                  <span
                    key={weight.id}
                    data-testid="balanca-weight"
                    data-id={weight.id}
                    data-x={weight.x.toFixed(3)}
                    data-weight={weight.weight}
                    data-landed={landed ? "true" : "false"}
                    aria-hidden="true"
                    className={cn(
                      "balanca-weight",
                      `balanca-weight-${weight.weight}`,
                      landed && "balanca-weight-landed",
                    )}
                    style={{
                      "--balanca-x": `${(50 + weight.x * 50).toFixed(2)}%`,
                      "--balanca-y": `${yPercent.toFixed(2)}%`,
                    }}
                  >
                    {weight.weight}
                  </span>
                );
              })}

              {floats.map((float) => (
                <span
                  key={float.id}
                  className={cn(
                    "balanca-float absolute text-sm font-black drop-shadow",
                    float.kind === "tip"
                      ? "text-destructive"
                      : "text-emerald-600 dark:text-emerald-400",
                  )}
                  style={{
                    "--balanca-x": `${float.x.toFixed(2)}%`,
                    "--balanca-y": `${float.y.toFixed(2)}%`,
                  }}
                >
                  {float.kind === "tip"
                    ? messages.tipFloat
                    : `${messages.settledFloat} ${messages.scoreFloat(float.points)}`}
                </span>
              ))}

              {state.status === "idle" ? (
                <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-2 bg-background/90 p-4 text-center backdrop-blur-sm">
                  <span className="grid h-12 w-12 place-items-center rounded-full bg-primary/15 text-primary">
                    <Scale className="h-6 w-6" />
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
                    data-testid="balanca-start"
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
                  className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-1.5 overflow-y-auto bg-background/94 p-3 text-center backdrop-blur-sm sm:p-4"
                  data-testid="balanca-finish"
                >
                  <p className="text-[11px] font-bold uppercase tracking-widest text-primary">
                    {finishHeadline}
                  </p>

                  <p
                    className="text-4xl font-black leading-none tabular-nums"
                    data-testid="balanca-final-score"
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

                  <dl className="mt-1 grid grid-cols-3 gap-x-4 gap-y-1 text-[11px]">
                    <div>
                      <dt className="text-muted-foreground">{messages.settledStatLabel}</dt>

                      <dd className="font-semibold">{state.settled}</dd>
                    </div>

                    <div>
                      <dt className="text-muted-foreground">{messages.mistakesLabel}</dt>

                      <dd className="font-semibold">{state.mistakes}</dd>
                    </div>

                    <div>
                      <dt className="text-muted-foreground">{messages.bestLabel}</dt>

                      <dd className="font-semibold tabular-nums">{shownBest}</dd>
                    </div>
                  </dl>

                  <div
                    className="mt-1 w-full max-w-xs space-y-0.5 rounded-lg border border-border/60 bg-muted/40 px-3 py-1.5 text-[11px] leading-snug"
                    data-testid="balanca-reward"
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
                          data-testid="balanca-reward-retry"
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
                        data-testid="balanca-record-bonus"
                        className="font-semibold text-amber-600 dark:text-amber-400"
                      >
                        {messages.recordBonus(recordBonusLabel)}
                      </p>
                    ) : null}

                    {reward !== "login" ? (
                      <div
                        className="border-t border-border/50 pt-0.5"
                        data-testid="balanca-loss"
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
                      data-testid="balanca-again"
                    >
                      <RotateCcw className="h-4 w-4" />
                      {messages.playAgain}
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      className="gap-2"
                      onClick={() => void shareRun()}
                      data-testid="balanca-share"
                    >
                      <Share2 className="h-4 w-4" />
                      {messages.shareButton}
                    </Button>
                  </div>

                  {shareStatus !== "idle" ? (
                    <p
                      aria-live="polite"
                      className="text-[10px] text-muted-foreground"
                      data-testid="balanca-share-status"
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

            {playing ? (
              <p className="mt-2 text-center text-[11px] text-muted-foreground">
                {messages.moveHint}
              </p>
            ) : null}
          </div>
        </>
      ) : null}
    </section>
  );
}
