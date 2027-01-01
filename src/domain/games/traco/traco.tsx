import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  ChevronLeft,
  Heart,
  PenTool,
  Play,
  RotateCcw,
  Share2,
  Sparkles,
  Square,
  Timer,
  Trophy,
  Volume2,
  VolumeX,
} from "lucide-react";

import { createTracoSound } from "../../../lib/games/traco-sound.js";
import {
  TRACO_DURATION_MS,
  TRACO_MAX_MISTAKES,
  beginTracoStroke,
  clearTracoStroke,
  extendTracoStroke,
  finishTraco,
  idleTraco,
  launchTraco,
  resultOfTraco,
  startTraco,
  tickTraco,
} from "../../../lib/games/traco.js";
import { cn } from "../../../lib/utils.js";
import { useMessages } from "../../../messages/messages-context.js";
import type { TracoEvent } from "../../../types/domain/games/traco-event.js";
import type { TracoProps } from "../../../types/domain/games/traco-props.js";
import type { TracoRng } from "../../../types/domain/games/traco-rng.js";
import type { TracoState } from "../../../types/domain/games/traco-state.js";
import { AppLink } from "../../../ui/app-link.js";
import { Button } from "../../../ui/button.js";

/**
 * Traço: desenhe uma rampa com dedo/mouse (ou limpe com Delete) e solte a bola com o botão ou
 * Espaço para rolar até a cesta. Sala concluída vale 200 pontos; bola parada fora da cesta custa
 * uma vida (até 3) e 1 faísca. O motor puro vive em lib/games/traco.ts.
 */
export function Traco({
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
}: TracoProps) {
  const messages = useMessages().traco;
  const [state, setState] = useState<TracoState>(() => idleTraco());
  const stateRef = useRef(state);
  const rngRef = useRef<TracoRng>(Math.random);
  const sound = useMemo(() => createTracoSound(), []);
  const soundEnabledRef = useRef(soundEnabled);
  const callbacksRef = useRef({ onRunStarted, onRunFinished });
  const finishReportedRef = useRef(false);
  const bestAtStartRef = useRef(bestScore);
  const drawingRef = useRef(false);
  const [floats, setFloats] = useState<
    Array<{ id: number; kind: "room" | "miss"; x: number; y: number; points: number }>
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
    (events: TracoEvent[]) => {
      if (events.length === 0) return;
      const created: Array<{
        id: number;
        kind: "room" | "miss";
        x: number;
        y: number;
        points: number;
      }> = [];
      for (const event of events) {
        if (event.type === "launch") {
          if (soundEnabledRef.current) sound.launch();
        } else if (event.type === "room") {
          if (soundEnabledRef.current) sound.room();
          created.push({
            id: floatIdRef.current++,
            kind: "room",
            x: event.x * 100,
            y: event.y * 100,
            points: event.points,
          });
          setFlash({ kind: "good", id: flashIdRef.current++ });
        } else if (event.type === "miss") {
          if (soundEnabledRef.current) sound.miss();
          created.push({ id: floatIdRef.current++, kind: "miss", x: 50, y: 50, points: 0 });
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
    (result: { state: TracoState; events: TracoEvent[] }) => {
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
        callbacksRef.current.onRunFinished(resultOfTraco(result.state));
      }
    },
    [handleEvents],
  );

  useEffect(() => {
    if (state.status !== "playing") return;
    let frame = 0;
    const loop = () => {
      const now = performance.now();
      const result = tickTraco(stateRef.current, now, rngRef.current);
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
      drawingRef.current = false;
      finishReportedRef.current = false;
      bestAtStartRef.current = bestScore;
      if (soundEnabledRef.current) sound.start();
      const now = performance.now();
      rngRef.current = Math.random;
      const next = startTraco(now, rngRef.current);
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

  const pointFromEvent = useCallback((clientX: number, clientY: number, target: HTMLElement) => {
    const rect = target.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return {
      x: (clientX - rect.left) / rect.width,
      y: (clientY - rect.top) / rect.height,
    };
  }, []);

  const launchNow = useCallback(() => {
    if (stateRef.current.status !== "playing" || stateRef.current.flying) return;
    if (stateRef.current.stroke.length < 2) return;
    applyResult(launchTraco(stateRef.current, performance.now()));
  }, [applyResult]);

  const finishRun = useCallback(() => {
    if (stateRef.current.status !== "playing") return;
    const now = performance.now();
    applyResult(finishTraco(stateRef.current, now));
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
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)
      ) {
        return;
      }
      if (stateRef.current.status !== "playing") return;
      if (event.key === " " || event.key === "Enter") {
        if (stateRef.current.flying) return;
        event.preventDefault();
        launchNow();
        return;
      }
      if (event.key === "Backspace" || event.key === "Delete") {
        if (stateRef.current.flying) return;
        event.preventDefault();
        const next = clearTracoStroke(stateRef.current);
        if (next !== stateRef.current) {
          stateRef.current = next;
          setState(next);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [launchNow]);

  const elapsedMs =
    state.status === "playing"
      ? Math.min(TRACO_DURATION_MS, Math.max(0, state.lastTickAt - state.startedAt))
      : state.status === "finished"
        ? Math.min(TRACO_DURATION_MS, Math.max(0, state.finishedAt - state.startedAt))
        : 0;
  const elapsedSeconds = Math.max(0, Math.floor(elapsedMs / 1_000));
  const elapsedLabel = `${Math.floor(elapsedSeconds / 60)}:${String(elapsedSeconds % 60).padStart(2, "0")}`;
  const progressRatio = Math.min(1, elapsedMs / TRACO_DURATION_MS);
  const shownBest = Math.max(bestScore, state.score);
  const isNewRecord =
    state.status === "finished" && state.score > 0 && state.score > bestAtStartRef.current;
  const missing = Math.max(0, goal - state.score);
  const lives = Math.max(0, TRACO_MAX_MISTAKES - state.mistakes);
  const playing = state.status === "playing";
  const strokePoints = state.stroke
    .map((point) => `${(point.x * 100).toFixed(2)},${(point.y * 100).toFixed(2)}`)
    .join(" ");
  const finishHeadline =
    state.finishReason === "time"
      ? messages.finishTime
      : state.finishReason === "mistakes"
        ? messages.finishMistakes
        : messages.finishManual;

  return (
    <section
      className="surface-card mx-auto w-full max-w-2xl p-4 sm:p-6"
      aria-labelledby="traco-title"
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
            id="traco-title"
            className="mt-1 flex items-center gap-2 text-2xl font-black sm:text-3xl"
          >
            <PenTool className="h-6 w-6 text-primary" />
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
              data-testid="traco-finish-button"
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
            data-testid="traco-sound"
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

                <p className="text-2xl font-black tabular-nums" data-testid="traco-score">
                  {state.score}
                </p>
              </div>

              <div className="min-w-0 text-center">
                <span
                  className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-bold text-primary"
                  data-testid="traco-room"
                >
                  <PenTool className="h-3 w-3" />
                  {messages.roomLabel(state.rooms + 1)}
                </span>
              </div>

              <div className="text-right">
                <p className="flex items-center justify-end gap-1 text-xs font-semibold tabular-nums text-foreground">
                  <Timer className="h-3.5 w-3.5 text-primary" />

                  <span data-testid="traco-time">{messages.time(elapsedLabel)}</span>
                </p>

                <p className="mt-0.5 text-xs text-muted-foreground" data-testid="traco-best">
                  {shownBest > 0 ? messages.best(shownBest) : messages.noBest}
                </p>
              </div>
            </div>

            <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted" aria-hidden="true">
              <span
                className="traco-progress-fill block h-full rounded-full bg-primary"
                style={{ "--traco-progress": progressRatio.toFixed(3) }}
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
                data-testid="traco-lives"
                data-lives={lives}
                aria-label={messages.livesLabel(lives)}
              >
                {Array.from({ length: TRACO_MAX_MISTAKES }, (_, index) => (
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

          <div className="relative mx-auto mt-4 w-full max-w-[360px] sm:max-w-[400px]">
            <div
              role="application"
              tabIndex={0}
              aria-label={messages.arenaLabel}
              data-testid="traco-arena"
              data-status={state.status}
              data-mistakes={state.mistakes}
              data-rooms={state.rooms}
              data-flying={state.flying ? "true" : "false"}
              data-stroke-points={state.stroke.length}
              data-start-x={state.startX.toFixed(4)}
              data-start-y={state.startY.toFixed(4)}
              data-cup-x={state.cupX.toFixed(4)}
              data-cup-y={state.cupY.toFixed(4)}
              data-ball-x={state.ballX.toFixed(4)}
              data-ball-y={state.ballY.toFixed(4)}
              data-finish-reason={state.finishReason ?? ""}
              onPointerDown={(event) => {
                if (stateRef.current.status !== "playing" || stateRef.current.flying) return;
                event.currentTarget.setPointerCapture?.(event.pointerId);
                const point = pointFromEvent(event.clientX, event.clientY, event.currentTarget);
                if (!point) return;
                drawingRef.current = true;
                const next = beginTracoStroke(stateRef.current, point.x, point.y);
                if (next !== stateRef.current) {
                  stateRef.current = next;
                  setState(next);
                }
              }}
              onPointerMove={(event) => {
                if (!drawingRef.current) return;
                if (stateRef.current.status !== "playing" || stateRef.current.flying) return;
                const point = pointFromEvent(event.clientX, event.clientY, event.currentTarget);
                if (!point) return;
                const next = extendTracoStroke(stateRef.current, point.x, point.y);
                if (next !== stateRef.current) {
                  stateRef.current = next;
                  setState(next);
                }
              }}
              onPointerUp={() => {
                drawingRef.current = false;
              }}
              onPointerCancel={() => {
                drawingRef.current = false;
              }}
              className={cn(
                "traco-arena relative aspect-square w-full touch-none select-none overflow-hidden rounded-2xl border-2 border-border outline-none focus-visible:ring-2 focus-visible:ring-primary",
                playing && !state.flying && "cursor-crosshair",
                flash?.kind === "good" && "traco-arena-good",
                flash?.kind === "bad" && "traco-arena-bad",
              )}
            >
              <span aria-hidden="true" className="traco-grid" />
              <span
                aria-hidden="true"
                data-testid="traco-start-marker"
                className="traco-start"
                style={{
                  "--traco-x": `${(state.startX * 100).toFixed(2)}%`,
                  "--traco-y": `${(state.startY * 100).toFixed(2)}%`,
                }}
              />
              <span
                aria-hidden="true"
                data-testid="traco-cup"
                className="traco-cup"
                style={{
                  "--traco-x": `${(state.cupX * 100).toFixed(2)}%`,
                  "--traco-y": `${(state.cupY * 100).toFixed(2)}%`,
                }}
              />

              {state.obstacles.map((block, index) => (
                <span
                  key={index}
                  aria-hidden="true"
                  data-testid="traco-obstacle"
                  className="traco-obstacle"
                  style={{
                    "--traco-x": `${(block.x * 100).toFixed(2)}%`,
                    "--traco-y": `${(block.y * 100).toFixed(2)}%`,
                    "--traco-w": `${(block.w * 100).toFixed(2)}%`,
                    "--traco-h": `${(block.h * 100).toFixed(2)}%`,
                  }}
                />
              ))}

              {state.stroke.length > 1 ? (
                <svg
                  aria-hidden="true"
                  data-testid="traco-stroke"
                  className="traco-stroke"
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                >
                  <polyline points={strokePoints} />
                </svg>
              ) : null}

              <span
                aria-hidden="true"
                data-testid="traco-ball"
                className={cn("traco-ball", state.flying && "traco-ball-flying")}
                style={{
                  "--traco-x": `${(state.ballX * 100).toFixed(2)}%`,
                  "--traco-y": `${(state.ballY * 100).toFixed(2)}%`,
                }}
              />

              {floats.map((float) => (
                <span
                  key={float.id}
                  className={cn(
                    "traco-float absolute text-sm font-black drop-shadow",
                    float.kind === "miss"
                      ? "text-destructive"
                      : "text-emerald-600 dark:text-emerald-400",
                  )}
                  style={{
                    "--traco-x": `${float.x.toFixed(2)}%`,
                    "--traco-y": `${float.y.toFixed(2)}%`,
                  }}
                >
                  {float.kind === "miss"
                    ? messages.missFloat
                    : `${messages.roomFloat} ${messages.scoreFloat(float.points)}`}
                </span>
              ))}

              {state.status === "idle" ? (
                <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-2 bg-background/90 p-4 text-center backdrop-blur-sm">
                  <span className="grid h-12 w-12 place-items-center rounded-full bg-primary/15 text-primary">
                    <PenTool className="h-6 w-6" />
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
                    data-testid="traco-start"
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
                  data-testid="traco-finish"
                >
                  <p className="text-[11px] font-bold uppercase tracking-widest text-primary">
                    {finishHeadline}
                  </p>

                  <p
                    className="text-4xl font-black leading-none tabular-nums"
                    data-testid="traco-final-score"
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
                      <dt className="text-muted-foreground">{messages.roomsStatLabel}</dt>

                      <dd className="font-semibold">{state.rooms}</dd>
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
                    data-testid="traco-reward"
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
                          data-testid="traco-reward-retry"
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
                        data-testid="traco-record-bonus"
                        className="font-semibold text-amber-600 dark:text-amber-400"
                      >
                        {messages.recordBonus(recordBonusLabel)}
                      </p>
                    ) : null}

                    {reward !== "login" ? (
                      <div
                        className="border-t border-border/50 pt-0.5"
                        data-testid="traco-loss"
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
                      data-testid="traco-again"
                    >
                      <RotateCcw className="h-4 w-4" />
                      {messages.playAgain}
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      className="gap-2"
                      onClick={() => void shareRun()}
                      data-testid="traco-share"
                    >
                      <Share2 className="h-4 w-4" />
                      {messages.shareButton}
                    </Button>
                  </div>

                  {shareStatus !== "idle" ? (
                    <p
                      aria-live="polite"
                      className="text-[10px] text-muted-foreground"
                      data-testid="traco-share-status"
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
              <div className="mt-3 flex flex-col items-center gap-1.5">
                <Button
                  type="button"
                  size="lg"
                  className="gap-2"
                  onClick={launchNow}
                  disabled={state.flying || state.stroke.length < 2}
                  data-testid="traco-launch"
                >
                  <Play className="h-4 w-4" />
                  {messages.launchButton}
                </Button>

                <p className="text-center text-[11px] text-muted-foreground">{messages.drawHint}</p>
              </div>
            ) : null}
          </div>
        </>
      ) : null}
    </section>
  );
}
