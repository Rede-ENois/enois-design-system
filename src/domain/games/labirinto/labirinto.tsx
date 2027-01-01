import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  ChevronLeft,
  Compass,
  Heart,
  Play,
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

import { createLabirintoSound } from "../../../lib/games/labirinto-sound.js";
import {
  LABIRINTO_COLS,
  LABIRINTO_DURATION_MS,
  LABIRINTO_EXIT_COL,
  LABIRINTO_EXIT_ROW,
  LABIRINTO_MAX_MISTAKES,
  LABIRINTO_ROWS,
  finishLabirinto,
  idleLabirinto,
  resultOfLabirinto,
  startLabirinto,
  tickLabirinto,
  tiltLabirinto,
} from "../../../lib/games/labirinto.js";
import { cn } from "../../../lib/utils.js";
import { useMessages } from "../../../messages/messages-context.js";
import type { LabirintoEvent } from "../../../types/domain/games/labirinto-event.js";
import type { LabirintoProps } from "../../../types/domain/games/labirinto-props.js";
import type { LabirintoRng } from "../../../types/domain/games/labirinto-rng.js";
import type { LabirintoState } from "../../../types/domain/games/labirinto-state.js";
import { AppLink } from "../../../ui/app-link.js";
import { Button } from "../../../ui/button.js";

function percentX(col: number): string {
  return `${(((col + 0.5) / LABIRINTO_COLS) * 100).toFixed(2)}%`;
}

function percentY(row: number): string {
  return `${(((row + 0.5) / LABIRINTO_ROWS) * 100).toFixed(2)}%`;
}

/**
 * Labirinto: incline o tabuleiro (dedo, mouse ou setas/WASD) para rolar a bolinha até a saída,
 * pegando estrelas e desviando dos buracos. Três quedas encerram a partida; o motor puro vive em
 * lib/games/labirinto.ts e esta view cuida de rAF, som, HUD, resumo, prêmio e perda no cofre.
 */
export function Labirinto({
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
}: LabirintoProps) {
  const messages = useMessages().labirinto;
  const [state, setState] = useState<LabirintoState>(() => idleLabirinto());
  const stateRef = useRef(state);
  const rngRef = useRef<LabirintoRng>(Math.random);
  const sound = useMemo(() => createLabirintoSound(), []);
  const soundEnabledRef = useRef(soundEnabled);
  const callbacksRef = useRef({ onRunStarted, onRunFinished });
  const finishReportedRef = useRef(false);
  const bestAtStartRef = useRef(bestScore);
  const keysRef = useRef<Set<string>>(new Set());
  const pointerActiveRef = useRef(false);
  const [floats, setFloats] = useState<
    Array<{
      id: number;
      kind: "star" | "room" | "fall";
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
    (events: LabirintoEvent[]) => {
      if (events.length === 0) return;
      const created: Array<{
        id: number;
        kind: "star" | "room" | "fall";
        x: number;
        y: number;
        points: number;
      }> = [];
      for (const event of events) {
        if (event.type === "star") {
          if (soundEnabledRef.current) sound.star();
          created.push({
            id: floatIdRef.current++,
            kind: "star",
            x: ((event.col + 0.5) / LABIRINTO_COLS) * 100,
            y: ((event.row + 0.5) / LABIRINTO_ROWS) * 100,
            points: event.points,
          });
          setFlash({ kind: "good", id: flashIdRef.current++ });
        } else if (event.type === "room") {
          if (soundEnabledRef.current) sound.room();
          created.push({
            id: floatIdRef.current++,
            kind: "room",
            x: 50,
            y: 50,
            points: event.points,
          });
          setFlash({ kind: "good", id: flashIdRef.current++ });
        } else if (event.type === "fall") {
          if (soundEnabledRef.current) sound.fall();
          created.push({
            id: floatIdRef.current++,
            kind: "fall",
            x: ((event.col + 0.5) / LABIRINTO_COLS) * 100,
            y: ((event.row + 0.5) / LABIRINTO_ROWS) * 100,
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
    (result: { state: LabirintoState; events: LabirintoEvent[] }) => {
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
        callbacksRef.current.onRunFinished(resultOfLabirinto(result.state));
      }
    },
    [handleEvents],
  );

  useEffect(() => {
    if (state.status !== "playing") return;
    let frame = 0;
    const loop = () => {
      const now = performance.now();
      const result = tickLabirinto(stateRef.current, now, rngRef.current);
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
      keysRef.current.clear();
      pointerActiveRef.current = false;
      finishReportedRef.current = false;
      bestAtStartRef.current = bestScore;
      if (soundEnabledRef.current) sound.start();
      const now = performance.now();
      rngRef.current = Math.random;
      const next = startLabirinto(now, rngRef.current);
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

  const tiltFromPointer = useCallback((clientX: number, clientY: number, target: HTMLElement) => {
    if (stateRef.current.status !== "playing") return;
    const rect = target.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const nx = (clientX - (rect.left + rect.width / 2)) / (rect.width * 0.36);
    const ny = (clientY - (rect.top + rect.height / 2)) / (rect.height * 0.36);
    const next = tiltLabirinto(stateRef.current, nx, ny);
    if (next !== stateRef.current) {
      stateRef.current = next;
      setState(next);
    }
  }, []);

  const releaseTilt = useCallback(() => {
    pointerActiveRef.current = false;
    if (stateRef.current.status !== "playing") return;
    const cleared = tiltLabirinto(stateRef.current, 0, 0);
    if (cleared !== stateRef.current) {
      stateRef.current = cleared;
      setState(cleared);
    }
  }, []);

  const finishRun = useCallback(() => {
    if (stateRef.current.status !== "playing") return;
    const now = performance.now();
    applyResult(finishLabirinto(stateRef.current, now));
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
    const syncTilt = () => {
      if (stateRef.current.status !== "playing") return;
      const left = keys.has("ArrowLeft") || keys.has("a") || keys.has("A");
      const right = keys.has("ArrowRight") || keys.has("d") || keys.has("D");
      const up = keys.has("ArrowUp") || keys.has("w") || keys.has("W");
      const down = keys.has("ArrowDown") || keys.has("s") || keys.has("S");
      const x = (right ? 1 : 0) - (left ? 1 : 0);
      const y = (down ? 1 : 0) - (up ? 1 : 0);
      const length = Math.hypot(x, y);
      const next = tiltLabirinto(
        stateRef.current,
        length > 0 ? x / length : 0,
        length > 0 ? y / length : 0,
      );
      if (next !== stateRef.current) {
        stateRef.current = next;
        setState(next);
      }
    };
    const isTiltKey = (key: string) =>
      key === "ArrowLeft" ||
      key === "ArrowRight" ||
      key === "ArrowUp" ||
      key === "ArrowDown" ||
      key === "a" ||
      key === "A" ||
      key === "d" ||
      key === "D" ||
      key === "w" ||
      key === "W" ||
      key === "s" ||
      key === "S";
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)
      ) {
        return;
      }
      if (!isTiltKey(event.key)) return;
      if (stateRef.current.status !== "playing") return;
      event.preventDefault();
      if (keys.has(event.key)) return;
      keys.add(event.key);
      syncTilt();
    };
    const onKeyUp = (event: globalThis.KeyboardEvent) => {
      if (!keys.delete(event.key)) return;
      syncTilt();
    };
    const onBlur = () => {
      if (keys.size === 0) return;
      keys.clear();
      syncTilt();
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

  const elapsedMs =
    state.status === "playing"
      ? Math.min(LABIRINTO_DURATION_MS, Math.max(0, state.lastTickAt - state.startedAt))
      : state.status === "finished"
        ? Math.min(LABIRINTO_DURATION_MS, Math.max(0, state.finishedAt - state.startedAt))
        : 0;
  const elapsedSeconds = Math.max(0, Math.floor(elapsedMs / 1_000));
  const elapsedLabel = `${Math.floor(elapsedSeconds / 60)}:${String(elapsedSeconds % 60).padStart(2, "0")}`;
  const progressRatio = Math.min(1, elapsedMs / LABIRINTO_DURATION_MS);
  const progressPercent = Math.min(100, Math.floor(progressRatio * 100));
  const shownBest = Math.max(bestScore, state.score);
  const isNewRecord =
    state.status === "finished" && state.score > 0 && state.score > bestAtStartRef.current;
  const missing = Math.max(0, goal - state.score);
  const lives = Math.max(0, LABIRINTO_MAX_MISTAKES - state.mistakes);
  const respawning = state.status === "playing" && state.lastTickAt < state.respawnUntil;
  const finishHeadline =
    state.finishReason === "time"
      ? messages.finishTime
      : state.finishReason === "mistakes"
        ? messages.finishMistakes
        : messages.finishManual;

  return (
    <section
      className="surface-card mx-auto w-full max-w-2xl p-4 sm:p-6"
      aria-labelledby="labirinto-title"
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
            id="labirinto-title"
            className="mt-1 flex items-center gap-2 text-2xl font-black sm:text-3xl"
          >
            <Compass className="h-6 w-6 text-primary" />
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
              data-testid="labirinto-finish-button"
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
            data-testid="labirinto-sound"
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

                <p className="text-2xl font-black tabular-nums" data-testid="labirinto-score">
                  {state.score}
                </p>
              </div>

              <div className="min-w-0 text-center">
                <span
                  className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-bold text-primary"
                  data-testid="labirinto-room"
                >
                  {messages.roomLabel(state.rooms + 1)}
                </span>
              </div>

              <div className="text-right">
                <p className="flex items-center justify-end gap-1 text-xs font-semibold tabular-nums text-foreground">
                  <Timer className="h-3.5 w-3.5 text-primary" />

                  <span data-testid="labirinto-time">{messages.time(elapsedLabel)}</span>
                </p>

                <p className="mt-0.5 text-xs text-muted-foreground" data-testid="labirinto-best">
                  {shownBest > 0 ? messages.best(shownBest) : messages.noBest}
                </p>
              </div>
            </div>

            <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted" aria-hidden="true">
              <span
                className="labirinto-progress-fill block h-full rounded-full bg-primary"
                style={{ "--labirinto-progress": progressRatio.toFixed(3) }}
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
                data-testid="labirinto-lives"
                data-lives={lives}
                aria-label={messages.livesLabel(lives)}
              >
                {Array.from({ length: LABIRINTO_MAX_MISTAKES }, (_, index) => (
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

          <div className="relative mx-auto mt-4 w-full max-w-[360px]">
            <div
              role="application"
              tabIndex={0}
              aria-label={messages.arenaLabel}
              data-testid="labirinto-board"
              data-status={state.status}
              data-mistakes={state.mistakes}
              data-stars={state.starsCollected}
              data-rooms={state.rooms}
              data-ball-x={state.ballX.toFixed(3)}
              data-ball-y={state.ballY.toFixed(3)}
              data-tilt-x={state.tiltX.toFixed(2)}
              data-tilt-y={state.tiltY.toFixed(2)}
              data-respawning={respawning ? "true" : "false"}
              data-finish-reason={state.finishReason ?? ""}
              onPointerDown={(event) => {
                if (stateRef.current.status !== "playing") return;
                pointerActiveRef.current = true;
                event.currentTarget.setPointerCapture?.(event.pointerId);
                tiltFromPointer(event.clientX, event.clientY, event.currentTarget);
              }}
              onPointerMove={(event) => {
                if (stateRef.current.status !== "playing") return;
                tiltFromPointer(event.clientX, event.clientY, event.currentTarget);
              }}
              onPointerUp={releaseTilt}
              onPointerCancel={releaseTilt}
              onPointerLeave={releaseTilt}
              onLostPointerCapture={releaseTilt}
              className={cn(
                "labirinto-board relative aspect-[9/13] w-full touch-none select-none overflow-hidden rounded-2xl border-2 border-border outline-none focus-visible:ring-2 focus-visible:ring-primary",
                state.status === "playing" && "cursor-pointer",
                flash?.kind === "good" && "labirinto-board-good",
                flash?.kind === "bad" && "labirinto-board-bad",
              )}
            >
              {state.grid.map((row, rowIndex) =>
                row.split("").map((cell, colIndex) => {
                  if (cell === "#") return null;
                  return (
                    <span
                      key={`${rowIndex}-${colIndex}`}
                      aria-hidden="true"
                      data-testid={
                        cell === "O"
                          ? "labirinto-hole"
                          : cell === "E"
                            ? "labirinto-exit"
                            : undefined
                      }
                      className={cn(
                        "labirinto-cell",
                        cell === "O"
                          ? "labirinto-cell-hole"
                          : cell === "E"
                            ? "labirinto-cell-exit"
                            : "labirinto-cell-floor",
                      )}
                      style={{
                        "--labirinto-col": colIndex,
                        "--labirinto-row": rowIndex,
                      }}
                    />
                  );
                }),
              )}

              {state.grid.length > 0 ? (
                <span
                  aria-hidden="true"
                  className="labirinto-exit-marker"
                  style={{
                    "--labirinto-x": percentX(LABIRINTO_EXIT_COL),
                    "--labirinto-y": percentY(LABIRINTO_EXIT_ROW),
                  }}
                >
                  <Trophy className="h-3.5 w-3.5" />
                </span>
              ) : null}

              {state.stars
                .filter((star) => !star.collected)
                .map((star) => (
                  <span
                    key={star.id}
                    data-testid="labirinto-star"
                    aria-hidden="true"
                    className="labirinto-star"
                    style={{
                      "--labirinto-x": percentX(star.col),
                      "--labirinto-y": percentY(star.row),
                    }}
                  >
                    <Star className="h-5 w-5 fill-amber-400 text-amber-500 drop-shadow" />
                  </span>
                ))}

              {state.grid.length > 0 ? (
                <span
                  data-testid="labirinto-ball"
                  aria-hidden="true"
                  className={cn(
                    "labirinto-ball",
                    respawning && "labirinto-ball-respawn",
                    flash?.kind === "bad" && "labirinto-ball-hit",
                  )}
                  style={{
                    "--labirinto-ball-x": (state.ballX / LABIRINTO_COLS).toFixed(4),
                    "--labirinto-ball-y": (state.ballY / LABIRINTO_ROWS).toFixed(4),
                  }}
                />
              ) : null}

              {floats.map((float) => (
                <span
                  key={float.id}
                  className={cn(
                    "labirinto-float absolute text-sm font-black drop-shadow-sm",
                    float.kind === "star"
                      ? "text-amber-500"
                      : float.kind === "room"
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-destructive",
                  )}
                  style={{
                    "--labirinto-x": `${float.x.toFixed(2)}%`,
                    "--labirinto-y": `${float.y.toFixed(2)}%`,
                  }}
                >
                  {float.kind === "star"
                    ? `${messages.starFloat} ${messages.scoreFloat(float.points)}`
                    : float.kind === "room"
                      ? `${messages.roomFloat} ${messages.scoreFloat(float.points)}`
                      : messages.fallFloat}
                </span>
              ))}

              {state.status === "idle" ? (
                <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2.5 bg-background/85 p-5 text-center backdrop-blur-sm">
                  <span className="grid h-14 w-14 place-items-center rounded-full bg-primary/15 text-primary">
                    <Compass className="h-7 w-7" />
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
                    data-testid="labirinto-start"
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
                  data-testid="labirinto-finish"
                >
                  <p className="text-[11px] font-bold uppercase tracking-widest text-primary">
                    {finishHeadline}
                  </p>

                  <p
                    className="text-4xl font-black leading-none tabular-nums"
                    data-testid="labirinto-final-score"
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
                      <dt className="text-muted-foreground">{messages.roomsLabel}</dt>

                      <dd className="font-semibold">{state.rooms}</dd>
                    </div>

                    <div>
                      <dt className="text-muted-foreground">{messages.starsLabel}</dt>

                      <dd className="font-semibold">{state.starsCollected}</dd>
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
                    data-testid="labirinto-reward"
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
                          data-testid="labirinto-reward-retry"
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
                        data-testid="labirinto-record-bonus"
                        className="font-semibold text-amber-600 dark:text-amber-400"
                      >
                        {messages.recordBonus(recordBonusLabel)}
                      </p>
                    ) : null}

                    {reward !== "login" ? (
                      <div
                        className="border-t border-border/50 pt-0.5"
                        data-testid="labirinto-loss"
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
                      data-testid="labirinto-again"
                    >
                      <RotateCcw className="h-4 w-4" />
                      {messages.playAgain}
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      className="gap-2"
                      onClick={() => void shareRun()}
                      data-testid="labirinto-share"
                    >
                      <Share2 className="h-4 w-4" />
                      {messages.shareButton}
                    </Button>
                  </div>

                  {shareStatus !== "idle" ? (
                    <p
                      aria-live="polite"
                      className="text-[10px] text-muted-foreground"
                      data-testid="labirinto-share-status"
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
