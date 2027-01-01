import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  ChevronLeft,
  Heart,
  Play,
  RotateCcw,
  Share2,
  Sparkles,
  Square,
  Target,
  Timer,
  Trophy,
  Volume2,
  VolumeX,
} from "lucide-react";

import { createCestaSound } from "../../../lib/games/cesta-sound.js";
import {
  CESTA_BACKBOARD_BOTTOM,
  CESTA_BACKBOARD_OFFSET,
  CESTA_BACKBOARD_TOP,
  CESTA_BALL_START_X,
  CESTA_BALL_START_Y,
  CESTA_DRAG_FULL,
  CESTA_DURATION_MS,
  CESTA_HOOP_Y,
  CESTA_MAX_MISTAKES,
  cestaHoopX,
  cestaTrajectory,
  finishCesta,
  idleCesta,
  resultOfCesta,
  setAimCesta,
  shootCesta,
  startCesta,
  tickCesta,
} from "../../../lib/games/cesta.js";
import { cn } from "../../../lib/utils.js";
import { useMessages } from "../../../messages/messages-context.js";
import type { CestaEvent } from "../../../types/domain/games/cesta-event.js";
import type { CestaProps } from "../../../types/domain/games/cesta-props.js";
import type { CestaRng } from "../../../types/domain/games/cesta-rng.js";
import type { CestaState } from "../../../types/domain/games/cesta-state.js";
import { AppLink } from "../../../ui/app-link.js";
import { Button } from "../../../ui/button.js";

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * Cesta: arraste para trás e solte para arremessar na cesta que desliza; bola limpa vale +50.
 * Três bolas perdidas encerram a partida (cada uma custa uma vida e 1 faísca); 60 s no relógio.
 * O motor puro vive em lib/games/cesta.ts e esta view cuida de rAF, som, mira, HUD e faíscas.
 */
export function Cesta({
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
}: CestaProps) {
  const messages = useMessages().cesta;
  const [state, setState] = useState<CestaState>(() => idleCesta());
  const stateRef = useRef(state);
  const rngRef = useRef<CestaRng>(Math.random);
  const sound = useMemo(() => createCestaSound(), []);
  const soundEnabledRef = useRef(soundEnabled);
  const callbacksRef = useRef({ onRunStarted, onRunFinished });
  const finishReportedRef = useRef(false);
  const bestAtStartRef = useRef(bestScore);
  const aimingRef = useRef(false);
  const movedRef = useRef(false);
  const [aiming, setAiming] = useState(false);
  const [floats, setFloats] = useState<
    Array<{ id: number; kind: "basket" | "swish" | "miss"; x: number; y: number; points: number }>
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
    (events: CestaEvent[]) => {
      if (events.length === 0) return;
      const created: Array<{
        id: number;
        kind: "basket" | "swish" | "miss";
        x: number;
        y: number;
        points: number;
      }> = [];
      for (const event of events) {
        if (event.type === "shoot") {
          if (soundEnabledRef.current) sound.shoot();
        } else if (event.type === "rim") {
          if (soundEnabledRef.current) sound.rim();
        } else if (event.type === "basket") {
          if (soundEnabledRef.current) {
            if (event.swish) sound.swish();
            else sound.basket();
          }
          created.push({
            id: floatIdRef.current++,
            kind: event.swish ? "swish" : "basket",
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
    (result: { state: CestaState; events: CestaEvent[] }) => {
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
        callbacksRef.current.onRunFinished(resultOfCesta(result.state));
      }
    },
    [handleEvents],
  );

  useEffect(() => {
    if (state.status !== "playing") return;
    let frame = 0;
    const loop = () => {
      const now = performance.now();
      const result = tickCesta(stateRef.current, now);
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
      aimingRef.current = false;
      movedRef.current = false;
      setAiming(false);
      finishReportedRef.current = false;
      bestAtStartRef.current = bestScore;
      if (soundEnabledRef.current) sound.start();
      const now = performance.now();
      rngRef.current = Math.random;
      const next = startCesta(now, rngRef.current);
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

  const updateAimFromPointer = useCallback(
    (clientX: number, clientY: number, target: HTMLElement) => {
      if (stateRef.current.status !== "playing" || stateRef.current.flying) return;
      const rect = target.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const pointerX = (clientX - rect.left) / rect.width;
      const pointerY = (clientY - rect.top) / rect.height;
      const dx = CESTA_BALL_START_X - pointerX;
      const dy = CESTA_BALL_START_Y - pointerY;
      const length = Math.hypot(dx, dy);
      if (length < 0.02) return;
      if (length > 0.06) movedRef.current = true;
      const power = clamp(length / CESTA_DRAG_FULL, 0.1, 1);
      const next = setAimCesta(stateRef.current, dx, dy, power);
      if (next !== stateRef.current) {
        stateRef.current = next;
        setState(next);
      }
    },
    [],
  );

  const shootNow = useCallback(() => {
    if (stateRef.current.status !== "playing" || stateRef.current.flying) return;
    applyResult(shootCesta(stateRef.current, performance.now()));
  }, [applyResult]);

  const finishRun = useCallback(() => {
    if (stateRef.current.status !== "playing") return;
    const now = performance.now();
    applyResult(finishCesta(stateRef.current, now));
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
      const key = event.key;
      const aimingKeys = [
        "ArrowLeft",
        "ArrowRight",
        "ArrowUp",
        "ArrowDown",
        "a",
        "d",
        "w",
        "s",
        "A",
        "D",
        "W",
        "S",
      ];
      if (aimingKeys.includes(key)) {
        if (stateRef.current.flying) return;
        event.preventDefault();
        let angle = Math.atan2(stateRef.current.aimY, stateRef.current.aimX);
        let power = stateRef.current.aimPower;
        if (key === "ArrowLeft" || key === "a" || key === "A") angle -= 0.07;
        else if (key === "ArrowRight" || key === "d" || key === "D") angle += 0.07;
        else if (key === "ArrowUp" || key === "w" || key === "W") power += 0.04;
        else power -= 0.04;
        angle = clamp(angle, -1.52, -0.12);
        power = clamp(power, 0.1, 1);
        const next = setAimCesta(stateRef.current, Math.cos(angle), Math.sin(angle), power);
        if (next !== stateRef.current) {
          stateRef.current = next;
          setState(next);
        }
        return;
      }
      if (key === " " || key === "Enter") {
        event.preventDefault();
        shootNow();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [shootNow]);

  const elapsedMs =
    state.status === "playing"
      ? Math.min(CESTA_DURATION_MS, Math.max(0, state.lastTickAt - state.startedAt))
      : state.status === "finished"
        ? Math.min(CESTA_DURATION_MS, Math.max(0, state.finishedAt - state.startedAt))
        : 0;
  const elapsedSeconds = Math.max(0, Math.floor(elapsedMs / 1_000));
  const elapsedLabel = `${Math.floor(elapsedSeconds / 60)}:${String(elapsedSeconds % 60).padStart(2, "0")}`;
  const progressRatio = Math.min(1, elapsedMs / CESTA_DURATION_MS);
  const shownBest = Math.max(bestScore, state.score);
  const isNewRecord =
    state.status === "finished" && state.score > 0 && state.score > bestAtStartRef.current;
  const missing = Math.max(0, goal - state.score);
  const lives = Math.max(0, CESTA_MAX_MISTAKES - state.mistakes);
  const playing = state.status === "playing";
  const hoopX = cestaHoopX(elapsedMs);
  const trajectory =
    playing && !state.flying
      ? cestaTrajectory(state.aimX, state.aimY, state.aimPower).slice(0, 24)
      : [];
  const finishHeadline =
    state.finishReason === "time"
      ? messages.finishTime
      : state.finishReason === "mistakes"
        ? messages.finishMistakes
        : messages.finishManual;

  return (
    <section
      className="surface-card mx-auto w-full max-w-2xl p-4 sm:p-6"
      aria-labelledby="cesta-title"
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
            id="cesta-title"
            className="mt-1 flex items-center gap-2 text-2xl font-black sm:text-3xl"
          >
            <Target className="h-6 w-6 text-primary" />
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
              data-testid="cesta-finish-button"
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
            data-testid="cesta-sound"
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

                <p className="text-2xl font-black tabular-nums" data-testid="cesta-score">
                  {state.score}
                </p>
              </div>

              <div className="min-w-0 text-center">
                <span
                  className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-bold text-primary"
                  data-testid="cesta-baskets"
                >
                  <Target className="h-3 w-3" />
                  {messages.basketsLabel(state.baskets)}
                </span>
              </div>

              <div className="text-right">
                <p className="flex items-center justify-end gap-1 text-xs font-semibold tabular-nums text-foreground">
                  <Timer className="h-3.5 w-3.5 text-primary" />

                  <span data-testid="cesta-time">{messages.time(elapsedLabel)}</span>
                </p>

                <p className="mt-0.5 text-xs text-muted-foreground" data-testid="cesta-best">
                  {shownBest > 0 ? messages.best(shownBest) : messages.noBest}
                </p>
              </div>
            </div>

            <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted" aria-hidden="true">
              <span
                className="cesta-progress-fill block h-full rounded-full bg-primary"
                style={{ "--cesta-progress": progressRatio.toFixed(3) }}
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
                data-testid="cesta-lives"
                data-lives={lives}
                aria-label={messages.livesLabel(lives)}
              >
                {Array.from({ length: CESTA_MAX_MISTAKES }, (_, index) => (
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

          <div className="relative mx-auto mt-4 w-full max-w-[340px] sm:max-w-[380px]">
            <div
              role="application"
              tabIndex={0}
              aria-label={messages.arenaLabel}
              data-testid="cesta-arena"
              data-status={state.status}
              data-mistakes={state.mistakes}
              data-baskets={state.baskets}
              data-swishes={state.swishes}
              data-flying={state.flying ? "true" : "false"}
              data-aim-x={state.aimX.toFixed(3)}
              data-aim-y={state.aimY.toFixed(3)}
              data-aim-power={state.aimPower.toFixed(3)}
              data-ball-x={state.ballX.toFixed(3)}
              data-ball-y={state.ballY.toFixed(3)}
              data-hoop-x={hoopX.toFixed(4)}
              data-finish-reason={state.finishReason ?? ""}
              onPointerDown={(event) => {
                if (stateRef.current.status !== "playing" || stateRef.current.flying) return;
                aimingRef.current = true;
                movedRef.current = false;
                setAiming(true);
                event.currentTarget.setPointerCapture?.(event.pointerId);
                updateAimFromPointer(event.clientX, event.clientY, event.currentTarget);
              }}
              onPointerMove={(event) => {
                if (!aimingRef.current) return;
                updateAimFromPointer(event.clientX, event.clientY, event.currentTarget);
              }}
              onPointerUp={() => {
                if (!aimingRef.current) return;
                aimingRef.current = false;
                setAiming(false);
                if (movedRef.current) {
                  movedRef.current = false;
                  shootNow();
                }
              }}
              onPointerCancel={() => {
                aimingRef.current = false;
                movedRef.current = false;
                setAiming(false);
              }}
              className={cn(
                "cesta-arena relative aspect-square w-full touch-none select-none overflow-hidden rounded-2xl border-2 border-border outline-none focus-visible:ring-2 focus-visible:ring-primary",
                playing && "cursor-pointer",
                flash?.kind === "good" && "cesta-arena-good",
                flash?.kind === "bad" && "cesta-arena-bad",
              )}
            >
              <span aria-hidden="true" className="cesta-court-line cesta-court-line-h" />
              <span aria-hidden="true" className="cesta-court-line cesta-court-line-v" />
              <span
                aria-hidden="true"
                className="cesta-backboard"
                style={{
                  "--cesta-x": `${((hoopX + CESTA_BACKBOARD_OFFSET) * 100).toFixed(2)}%`,
                  "--cesta-y": `${(((CESTA_BACKBOARD_TOP + CESTA_BACKBOARD_BOTTOM) / 2) * 100).toFixed(2)}%`,
                }}
              />
              <span
                aria-hidden="true"
                data-testid="cesta-rim"
                className="cesta-rim"
                style={{
                  "--cesta-x": `${(hoopX * 100).toFixed(2)}%`,
                  "--cesta-y": `${(CESTA_HOOP_Y * 100).toFixed(2)}%`,
                }}
              />
              <span
                aria-hidden="true"
                className="cesta-net"
                style={{
                  "--cesta-x": `${(hoopX * 100).toFixed(2)}%`,
                  "--cesta-y": `${((CESTA_HOOP_Y + 0.065) * 100).toFixed(2)}%`,
                }}
              />

              {trajectory.map((point, index) => (
                <span
                  key={index}
                  aria-hidden="true"
                  data-testid="cesta-aim-dot"
                  className="cesta-aim-dot"
                  style={{
                    "--cesta-x": `${(point.x * 100).toFixed(2)}%`,
                    "--cesta-y": `${(point.y * 100).toFixed(2)}%`,
                  }}
                />
              ))}

              <span
                aria-hidden="true"
                data-testid="cesta-ball"
                className={cn(
                  "cesta-ball",
                  aiming && "cesta-ball-aiming",
                  state.flying && "cesta-ball-flying",
                )}
                style={{
                  "--cesta-x": `${(state.ballX * 100).toFixed(2)}%`,
                  "--cesta-y": `${(state.ballY * 100).toFixed(2)}%`,
                }}
              />

              {floats.map((float) => (
                <span
                  key={float.id}
                  className={cn(
                    "cesta-float absolute text-sm font-black drop-shadow",
                    float.kind === "miss"
                      ? "text-destructive"
                      : float.kind === "swish"
                        ? "text-amber-500"
                        : "text-emerald-600 dark:text-emerald-400",
                  )}
                  style={{
                    "--cesta-x": `${float.x.toFixed(2)}%`,
                    "--cesta-y": `${float.y.toFixed(2)}%`,
                  }}
                >
                  {float.kind === "miss"
                    ? messages.missFloat
                    : float.kind === "swish"
                      ? `${messages.swishFloat} ${messages.scoreFloat(float.points)}`
                      : `${messages.basketFloat} ${messages.scoreFloat(float.points)}`}
                </span>
              ))}

              {state.status === "idle" ? (
                <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-2.5 bg-background/90 p-4 text-center backdrop-blur-sm">
                  <span className="grid h-14 w-14 place-items-center rounded-full bg-primary/15 text-primary">
                    <Target className="h-7 w-7" />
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
                    data-testid="cesta-start"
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
                  data-testid="cesta-finish"
                >
                  <p className="text-[11px] font-bold uppercase tracking-widest text-primary">
                    {finishHeadline}
                  </p>

                  <p
                    className="text-4xl font-black leading-none tabular-nums"
                    data-testid="cesta-final-score"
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
                      <dt className="text-muted-foreground">{messages.basketsStatLabel}</dt>

                      <dd className="font-semibold">{state.baskets}</dd>
                    </div>

                    <div>
                      <dt className="text-muted-foreground">{messages.swishesLabel}</dt>

                      <dd className="font-semibold">{state.swishes}</dd>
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
                    data-testid="cesta-reward"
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
                          data-testid="cesta-reward-retry"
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
                        data-testid="cesta-record-bonus"
                        className="font-semibold text-amber-600 dark:text-amber-400"
                      >
                        {messages.recordBonus(recordBonusLabel)}
                      </p>
                    ) : null}

                    {reward !== "login" ? (
                      <div
                        className="border-t border-border/50 pt-0.5"
                        data-testid="cesta-loss"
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
                      data-testid="cesta-again"
                    >
                      <RotateCcw className="h-4 w-4" />
                      {messages.playAgain}
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      className="gap-2"
                      onClick={() => void shareRun()}
                      data-testid="cesta-share"
                    >
                      <Share2 className="h-4 w-4" />
                      {messages.shareButton}
                    </Button>
                  </div>

                  {shareStatus !== "idle" ? (
                    <p
                      aria-live="polite"
                      className="text-[10px] text-muted-foreground"
                      data-testid="cesta-share-status"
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
                {messages.dragHint}
              </p>
            ) : null}
          </div>
        </>
      ) : null}
    </section>
  );
}
