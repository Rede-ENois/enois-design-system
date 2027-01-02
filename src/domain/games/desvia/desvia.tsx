import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  ChevronLeft,
  Heart,
  Play,
  Rocket,
  RotateCcw,
  Share2,
  Sparkles,
  Square,
  Star,
  Timer,
  Trophy,
  Volume2,
  VolumeX,
} from "lucide-react";

import { createDesviaSound } from "../../../lib/games/desvia-sound.js";
import {
  DESVIA_FAST_METEOR_HITBOX_RADIUS_PX,
  DESVIA_MAX_MISTAKES,
  DESVIA_METEOR_HITBOX_RADIUS_PX,
  DESVIA_ROUTE_MS,
  DESVIA_SHIP_HITBOX_RADIUS_PX,
  DESVIA_SHIP_Y,
  finishDesvia,
  idleDesvia,
  pointDesvia,
  resultOfDesvia,
  startDesvia,
  steerDesvia,
  steerDesviaY,
  tickDesvia,
} from "../../../lib/games/desvia.js";
import { cn } from "../../../lib/utils.js";
import { useMessages } from "../../../messages/messages-context.js";
import type { DesviaEvent } from "../../../types/domain/games/desvia-event.js";
import type { DesviaProps } from "../../../types/domain/games/desvia-props.js";
import type { DesviaRng } from "../../../types/domain/games/desvia-rng.js";
import type { DesviaState } from "../../../types/domain/games/desvia-state.js";
import { AppLink } from "../../../ui/app-link.js";
import { Button } from "../../../ui/button.js";

const SKY_DOTS = [
  { x: "7%", y: "14%", delay: "0s", size: "3px" },
  { x: "19%", y: "34%", delay: "1.1s", size: "2px" },
  { x: "31%", y: "9%", delay: "2.3s", size: "2px" },
  { x: "44%", y: "27%", delay: "0.6s", size: "3px" },
  { x: "57%", y: "12%", delay: "1.8s", size: "2px" },
  { x: "68%", y: "38%", delay: "0.3s", size: "2px" },
  { x: "79%", y: "18%", delay: "2.6s", size: "3px" },
  { x: "90%", y: "31%", delay: "1.4s", size: "2px" },
  { x: "13%", y: "58%", delay: "2s", size: "2px" },
  { x: "86%", y: "62%", delay: "0.9s", size: "2px" },
] as const;

/**
 * Desvia: steer the ship across a 45 s route, dodging meteors and catching stars. Three hits end
 * the run; the pure engine lives in lib/games/desvia.ts and this view owns rAF, sound, HUD,
 * summary, reward and treasury loss states.
 */
export function Desvia({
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
  debugHitboxes = false,
}: DesviaProps) {
  const messages = useMessages().desvia;
  const [state, setState] = useState<DesviaState>(() => idleDesvia());
  const stateRef = useRef(state);
  const rngRef = useRef<DesviaRng>(Math.random);
  const sound = useMemo(() => createDesviaSound(), []);
  const soundEnabledRef = useRef(soundEnabled);
  const callbacksRef = useRef({ onRunStarted, onRunFinished });
  const finishReportedRef = useRef(false);
  const bestAtStartRef = useRef(bestScore);
  const keysRef = useRef<Set<string>>(new Set());
  const boardRef = useRef<HTMLDivElement | null>(null);
  const [floats, setFloats] = useState<
    Array<{
      id: number;
      kind: "star" | "near" | "hit";
      x: number;
      y: number;
      points: number;
    }>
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
    (events: DesviaEvent[]) => {
      if (events.length === 0) return;
      const created: Array<{
        id: number;
        kind: "star" | "near" | "hit";
        x: number;
        y: number;
        points: number;
      }> = [];
      for (const event of events) {
        if (event.type === "collect") {
          if (soundEnabledRef.current) sound.collect();
          created.push({
            id: floatIdRef.current++,
            kind: "star",
            x: event.x,
            y: event.y,
            points: event.points,
          });
          setFlash({ kind: "good", id: flashIdRef.current++ });
        } else if (event.type === "nearMiss") {
          if (soundEnabledRef.current) sound.nearMiss();
          created.push({
            id: floatIdRef.current++,
            kind: "near",
            x: event.x,
            y: event.y,
            points: event.points,
          });
          setFlash({ kind: "good", id: flashIdRef.current++ });
        } else if (event.type === "hit") {
          if (soundEnabledRef.current) sound.hit();
          created.push({
            id: floatIdRef.current++,
            kind: "hit",
            x: event.x,
            y: event.y,
            points: 0,
          });
          setFlash({ kind: "bad", id: flashIdRef.current++ });
        } else if (event.type === "finish") {
          if (soundEnabledRef.current) sound.finish();
        }
      }
      if (flashTimeoutRef.current !== null) window.clearTimeout(flashTimeoutRef.current);
      flashTimeoutRef.current = window.setTimeout(() => {
        flashTimeoutRef.current = null;
        setFlash(null);
      }, 220);
      if (created.length === 0) return;
      setFloats((previous) => [...previous.slice(-8), ...created]);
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
    (result: { state: DesviaState; events: DesviaEvent[] }) => {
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
        callbacksRef.current.onRunFinished(resultOfDesvia(result.state));
      }
    },
    [handleEvents],
  );

  useEffect(() => {
    if (state.status !== "playing") return;
    let frame = 0;
    const loop = () => {
      const now = performance.now();
      const board = boardRef.current;
      const width = board?.clientWidth ?? 0;
      const height = board?.clientHeight ?? 0;
      const result = tickDesvia(
        stateRef.current,
        now,
        rngRef.current,
        width > 0 && height > 0 ? { width, height } : undefined,
      );
      if (result.state !== stateRef.current) applyResult(result);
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
      finishReportedRef.current = false;
      bestAtStartRef.current = bestScore;
      if (soundEnabledRef.current) sound.start();
      const now = performance.now();
      rngRef.current = Math.random;
      const next = startDesvia(now, rngRef.current);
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

  const moveShipTo = useCallback((clientX: number, clientY: number, target: HTMLElement) => {
    if (stateRef.current.status !== "playing") return;
    const rect = target.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const next = pointDesvia(
      stateRef.current,
      (clientX - rect.left) / rect.width,
      (clientY - rect.top) / rect.height,
    );
    if (next !== stateRef.current) {
      stateRef.current = next;
      setState(next);
    }
  }, []);

  const finishRun = useCallback(() => {
    if (stateRef.current.status !== "playing") return;
    const now = performance.now();
    applyResult(finishDesvia(stateRef.current, now));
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
    const syncSteer = () => {
      if (stateRef.current.status !== "playing") return;
      const left = keys.has("ArrowLeft") || keys.has("a") || keys.has("A");
      const right = keys.has("ArrowRight") || keys.has("d") || keys.has("D");
      const up = keys.has("ArrowUp") || keys.has("w") || keys.has("W");
      const down = keys.has("ArrowDown") || keys.has("s") || keys.has("S");
      const direction: -1 | 0 | 1 = left && !right ? -1 : right && !left ? 1 : 0;
      const vertical: -1 | 0 | 1 = up && !down ? -1 : down && !up ? 1 : 0;
      let next = steerDesvia(stateRef.current, direction);
      next = steerDesviaY(next, vertical);
      if (next !== stateRef.current) {
        stateRef.current = next;
        setState(next);
      }
    };
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)
      ) {
        return;
      }
      const key = event.key;
      if (
        key !== "ArrowLeft" &&
        key !== "ArrowRight" &&
        key !== "ArrowUp" &&
        key !== "ArrowDown" &&
        key !== "a" &&
        key !== "A" &&
        key !== "d" &&
        key !== "D" &&
        key !== "w" &&
        key !== "W" &&
        key !== "s" &&
        key !== "S"
      ) {
        return;
      }
      if (stateRef.current.status !== "playing") return;
      event.preventDefault();
      if (keys.has(key)) return;
      keys.add(key);
      syncSteer();
    };
    const onKeyUp = (event: globalThis.KeyboardEvent) => {
      if (!keys.delete(event.key)) return;
      syncSteer();
    };
    const onBlur = () => {
      if (keys.size === 0) return;
      keys.clear();
      syncSteer();
    };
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

  const shipY = state.shipY ?? DESVIA_SHIP_Y;
  const elapsedMs =
    state.status === "playing"
      ? Math.min(DESVIA_ROUTE_MS, Math.max(0, state.lastTickAt - state.startedAt))
      : state.status === "finished"
        ? Math.min(DESVIA_ROUTE_MS, Math.max(0, state.finishedAt - state.startedAt))
        : 0;
  const elapsedSeconds = Math.max(0, Math.floor(elapsedMs / 1_000));
  const elapsedLabel = `${Math.floor(elapsedSeconds / 60)}:${String(elapsedSeconds % 60).padStart(2, "0")}`;
  const progressRatio = Math.min(1, elapsedMs / DESVIA_ROUTE_MS);
  const progressPercent = Math.min(100, Math.floor(progressRatio * 100));
  const shownBest = Math.max(bestScore, state.score);
  const isNewRecord =
    state.status === "finished" && state.score > 0 && state.score > bestAtStartRef.current;
  const missing = Math.max(0, goal - state.score);
  const lives = Math.max(0, DESVIA_MAX_MISTAKES - state.mistakes);
  const shielded =
    state.status === "playing" && state.lastTickAt < state.invulnerableUntil && state.mistakes > 0;
  const finishHeadline =
    state.finishReason === "route"
      ? messages.finishRoute
      : state.finishReason === "mistakes"
        ? messages.finishMistakes
        : messages.finishManual;

  return (
    <section
      className="surface-card mx-auto w-full max-w-2xl p-4 sm:p-6"
      aria-labelledby="desvia-title"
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
            id="desvia-title"
            className="mt-1 flex items-center gap-2 text-2xl font-black sm:text-3xl"
          >
            <Rocket className="h-6 w-6 text-primary" />
            {messages.title}
          </h1>

          <p className="mt-1 max-w-lg text-sm text-muted-foreground">{messages.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2">
          {state.status === "playing" ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="gap-1.5"
              onClick={finishRun}
              data-testid="desvia-finish-button"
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
            data-testid="desvia-sound"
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

                <p className="text-2xl font-black tabular-nums" data-testid="desvia-score">
                  {state.score}
                </p>
              </div>

              <div className="min-w-0 text-center">
                <span
                  className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-bold text-primary"
                  data-testid="desvia-route"
                >
                  {messages.routeLabel(progressPercent)}
                </span>
              </div>

              <div className="text-right">
                <p className="flex items-center justify-end gap-1 text-xs font-semibold tabular-nums text-foreground">
                  <Timer className="h-3.5 w-3.5 text-primary" />

                  <span data-testid="desvia-time">{messages.time(elapsedLabel)}</span>
                </p>

                <p className="mt-0.5 text-xs text-muted-foreground" data-testid="desvia-best">
                  {shownBest > 0 ? messages.best(shownBest) : messages.noBest}
                </p>
              </div>
            </div>

            <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted" aria-hidden="true">
              <span
                className="desvia-progress-fill block h-full rounded-full bg-primary"
                style={{ "--desvia-progress": progressRatio.toFixed(3) }}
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
                data-testid="desvia-lives"
                data-lives={lives}
                aria-label={messages.livesLabel(lives)}
              >
                {Array.from({ length: DESVIA_MAX_MISTAKES }, (_, index) => (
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

          <div className="relative mx-auto mt-4 w-full max-w-[500px]">
            <div
              ref={boardRef}
              role="application"
              tabIndex={0}
              aria-label={messages.arenaLabel}
              data-testid="desvia-board"
              data-status={state.status}
              data-mistakes={state.mistakes}
              data-stars={state.stars}
              data-near-misses={state.nearMisses}
              data-ship-x={state.shipX.toFixed(3)}
              data-ship-y={shipY.toFixed(3)}
              data-finish-reason={state.finishReason ?? ""}
              onPointerDown={(event) =>
                moveShipTo(event.clientX, event.clientY, event.currentTarget)
              }
              onPointerMove={(event) =>
                moveShipTo(event.clientX, event.clientY, event.currentTarget)
              }
              className={cn(
                "desvia-arena relative h-[400px] w-full touch-none select-none overflow-hidden rounded-2xl border-2 border-border bg-card outline-none focus-visible:ring-2 focus-visible:ring-primary sm:h-[460px]",
                state.status === "playing" && "cursor-pointer",
                flash?.kind === "good" && "desvia-arena-good",
                flash?.kind === "bad" && "desvia-arena-bad",
              )}
            >
              {SKY_DOTS.map((dot) => (
                <span
                  key={`${dot.x}-${dot.y}`}
                  aria-hidden="true"
                  className="desvia-dot"
                  style={{
                    "--desvia-dot-x": dot.x,
                    "--desvia-dot-y": dot.y,
                    "--desvia-dot-delay": dot.delay,
                    "--desvia-dot-size": dot.size,
                  }}
                />
              ))}

              {state.entities.map((entity) =>
                entity.kind === "star" ? (
                  <span
                    key={entity.id}
                    data-testid="desvia-star"
                    aria-hidden="true"
                    className="desvia-star"
                    style={{
                      "--desvia-x": `${entity.x * 100}%`,
                      "--desvia-y": `${entity.y * 100}%`,
                    }}
                  >
                    <Star className="h-6 w-6 fill-amber-400 text-amber-500 drop-shadow" />
                  </span>
                ) : (
                  <span
                    key={entity.id}
                    data-testid="desvia-meteor"
                    data-fast={entity.fast ? "true" : "false"}
                    aria-hidden="true"
                    className={cn("desvia-meteor", entity.fast && "desvia-meteor-fast")}
                    style={{
                      "--desvia-x": `${entity.x * 100}%`,
                      "--desvia-y": `${entity.y * 100}%`,
                      "--desvia-hitbox-size": `${
                        (entity.fast
                          ? DESVIA_FAST_METEOR_HITBOX_RADIUS_PX
                          : DESVIA_METEOR_HITBOX_RADIUS_PX) * 2
                      }px`,
                    }}
                  >
                    <span className="desvia-meteor-core" />
                    {debugHitboxes ? (
                      <span
                        data-testid="desvia-hitbox-meteor"
                        aria-hidden="true"
                        className={cn(
                          "desvia-hitbox desvia-hitbox-meteor",
                          entity.fast && "desvia-hitbox-fast",
                        )}
                      />
                    ) : null}
                  </span>
                ),
              )}

              <span
                data-testid="desvia-ship"
                aria-hidden="true"
                className={cn(
                  "desvia-ship",
                  shielded && "desvia-ship-shield",
                  flash?.kind === "bad" && "desvia-ship-hit",
                )}
                style={{
                  "--desvia-x": `${state.shipX * 100}%`,
                  "--desvia-y": `${shipY * 100}%`,
                }}
              >
                <span className="desvia-thruster" />
                <Rocket className="relative h-9 w-9 -rotate-45 text-primary drop-shadow-lg" />
              </span>

              {debugHitboxes ? (
                <span
                  data-testid="desvia-hitbox-ship"
                  aria-hidden="true"
                  className="desvia-hitbox desvia-hitbox-ship"
                  style={{
                    "--desvia-x": `${state.shipX * 100}%`,
                    "--desvia-y": `${shipY * 100}%`,
                    "--desvia-hitbox-size": `${DESVIA_SHIP_HITBOX_RADIUS_PX * 2}px`,
                  }}
                />
              ) : null}

              {floats.map((float) => (
                <span
                  key={float.id}
                  className={cn(
                    "desvia-float absolute text-sm font-black drop-shadow-sm",
                    float.kind === "star"
                      ? "text-amber-500"
                      : float.kind === "near"
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-destructive",
                  )}
                  style={{
                    "--desvia-x": `${float.x * 100}%`,
                    "--desvia-y": `${float.y * 100}%`,
                  }}
                >
                  {float.kind === "star"
                    ? `${messages.starFloat} ${messages.scoreFloat(float.points)}`
                    : float.kind === "near"
                      ? `${messages.nearMissFloat} ${messages.scoreFloat(float.points)}`
                      : messages.hitFloat}
                </span>
              ))}

              {state.status === "idle" ? (
                <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2.5 bg-background/85 p-5 text-center backdrop-blur-sm">
                  <span className="grid h-14 w-14 place-items-center rounded-full bg-primary/15 text-primary">
                    <Rocket className="h-7 w-7" />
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
                    data-testid="desvia-start"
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
                  className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-1.5 overflow-y-auto bg-background/92 p-3 text-center backdrop-blur-sm sm:p-5"
                  data-testid="desvia-finish"
                >
                  <p className="text-[11px] font-bold uppercase tracking-widest text-primary">
                    {finishHeadline}
                  </p>

                  <p
                    className="text-4xl font-black leading-none tabular-nums"
                    data-testid="desvia-final-score"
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
                      <dt className="text-muted-foreground">{messages.starsLabel}</dt>

                      <dd className="font-semibold">{state.stars}</dd>
                    </div>

                    <div>
                      <dt className="text-muted-foreground">{messages.nearMissesLabel}</dt>

                      <dd className="font-semibold">{state.nearMisses}</dd>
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
                    data-testid="desvia-reward"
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
                          data-testid="desvia-reward-retry"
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
                        data-testid="desvia-record-bonus"
                        className="font-semibold text-amber-600 dark:text-amber-400"
                      >
                        {messages.recordBonus(recordBonusLabel)}
                      </p>
                    ) : null}

                    {reward !== "login" ? (
                      <div
                        className="border-t border-border/50 pt-0.5"
                        data-testid="desvia-loss"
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
                      data-testid="desvia-again"
                    >
                      <RotateCcw className="h-4 w-4" />
                      {messages.playAgain}
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      className="gap-2"
                      onClick={() => void shareRun()}
                      data-testid="desvia-share"
                    >
                      <Share2 className="h-4 w-4" />
                      {messages.shareButton}
                    </Button>
                  </div>

                  {shareStatus !== "idle" ? (
                    <p
                      aria-live="polite"
                      className="text-[10px] text-muted-foreground"
                      data-testid="desvia-share-status"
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
