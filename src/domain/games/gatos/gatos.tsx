import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  Cat,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  FlipHorizontal2,
  Heart,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Share2,
  Sparkles,
  Square,
  Timer,
  Trophy,
  Volume2,
  VolumeX,
} from "lucide-react";

import { createGatosSound } from "../../../lib/games/gatos-sound.js";
import {
  GATOS_COLS,
  GATOS_MAX_MISTAKES,
  GATOS_ROWS,
  dropGatos,
  finishGatos,
  gatosPieceCells,
  hardDropGatos,
  idleGatos,
  mirrorGatos,
  moveGatos,
  resultOfGatos,
  rotateGatos,
  startGatos,
  tickGatos,
} from "../../../lib/games/gatos.js";
import { cn } from "../../../lib/utils.js";
import { useMessages } from "../../../messages/messages-context.js";
import type { GatosEvent } from "../../../types/domain/games/gatos-event.js";
import type { GatosProps } from "../../../types/domain/games/gatos-props.js";
import type { GatosRng } from "../../../types/domain/games/gatos-rng.js";
import type { GatosState } from "../../../types/domain/games/gatos-state.js";
import { AppLink } from "../../../ui/app-link.js";
import { Button } from "../../../ui/button.js";

function GatosCatFace({ cat, className }: { cat: number; className?: string }) {
  const safeCat = ((cat % 7) + 7) % 7;
  return (
    <svg
      viewBox="0 0 32 32"
      aria-hidden="true"
      className={cn("gatos-cat", `gatos-cat-${safeCat}`, className)}
    >
      {safeCat === 4 ? (
        <path
          className="gatos-svg-patch"
          d="M16 19 C20 19 22 21 22 25 C20 28 18 29 16 29 C14 29 12 28 10 25 C10 21 12 19 16 19 Z"
        />
      ) : null}
      {safeCat === 5 ? (
        <path className="gatos-svg-patch2" d="M4 17 C5 11 8 7 12 6 C14 12 11 18 4 17 Z" />
      ) : null}
      <path className="gatos-svg-ear" d="M5 13 L4 4 L12 8 Z" />
      <path className="gatos-svg-ear" d="M27 13 L28 4 L20 8 Z" />
      <path
        className="gatos-svg-head"
        d="M16 5 C25 5 29 11 29 18 C29 26 23 29 16 29 C9 29 3 26 3 18 C3 11 7 5 16 5 Z"
      />
      {safeCat === 6 ? (
        <path
          className="gatos-svg-mask"
          d="M16 10 C21 10 24 14 24 19 C22 22 19 24 16 24 C13 24 10 22 8 19 C8 14 11 10 16 10 Z"
        />
      ) : null}
      <circle className="gatos-svg-eye" cx="10.5" cy="16" r="2.6" />
      <circle className="gatos-svg-eye" cx="21.5" cy="16" r="2.6" />
      <ellipse className="gatos-svg-pupil" cx="10.5" cy="16" rx="0.9" ry="2.2" />
      <ellipse className="gatos-svg-pupil" cx="21.5" cy="16" rx="0.9" ry="2.2" />
      <path className="gatos-svg-nose" d="M14.7 20.2 L17.3 20.2 L16 21.6 Z" />
      <path
        className="gatos-svg-whisker"
        d="M9 21 L3 20 M9 23 L3 24 M23 21 L29 20 M23 23 L29 24"
        fill="none"
      />
    </svg>
  );
}

/** Gatos: torre de peças-gato 10×15 com falas na hora do encaixe, linhas, combo e fugas do topo. */
export function Gatos({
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
}: GatosProps) {
  const messages = useMessages().gatos;
  const [state, setState] = useState<GatosState>(() => idleGatos());
  const stateRef = useRef(state);
  const rngRef = useRef<GatosRng>(Math.random);
  const sound = useMemo(() => createGatosSound(), []);
  const soundEnabledRef = useRef(soundEnabled);
  const callbacksRef = useRef({ onRunStarted, onRunFinished });
  const finishReportedRef = useRef(false);
  const bestAtStartRef = useRef(bestScore);
  const [clockNow, setClockNow] = useState(0);
  const lastClockRef = useRef(0);
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);
  const [floats, setFloats] = useState<
    Array<{
      id: number;
      x: number;
      y: number;
      text: string;
      kind: "lock" | "clear" | "overflow";
    }>
  >([]);
  const floatIdRef = useRef(1);
  const timeoutIdsRef = useRef<Set<number>>(new Set());
  const [bubble, setBubble] = useState<{
    id: number;
    cat: number | null;
    phrase: number;
    x: number;
    y: number;
    kind: "cat" | "overflow";
  } | null>(null);
  const bubbleIdRef = useRef(1);
  const bubbleTimeoutRef = useRef<number | null>(null);
  const shakeTimeoutRef = useRef<number | null>(null);
  const [shaking, setShaking] = useState(false);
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
      if (bubbleTimeoutRef.current !== null) window.clearTimeout(bubbleTimeoutRef.current);
      if (shakeTimeoutRef.current !== null) window.clearTimeout(shakeTimeoutRef.current);
    };
  }, []);

  const showBubble = useCallback(
    (next: {
      cat: number | null;
      phrase: number;
      x: number;
      y: number;
      kind: "cat" | "overflow";
    }) => {
      if (bubbleTimeoutRef.current !== null) window.clearTimeout(bubbleTimeoutRef.current);
      const id = bubbleIdRef.current++;
      setBubble({ id, ...next });
      const timeoutId = window.setTimeout(
        () => {
          bubbleTimeoutRef.current = null;
          setBubble((current) => (current && current.id === id ? null : current));
        },
        next.kind === "overflow" ? 2_600 : 2_400,
      );
      bubbleTimeoutRef.current = timeoutId;
    },
    [],
  );

  const addFloats = useCallback(
    (
      created: Array<{ x: number; y: number; text: string; kind: "lock" | "clear" | "overflow" }>,
    ) => {
      if (created.length === 0) return;
      const withIds = created.map((item) => ({ id: floatIdRef.current++, ...item }));
      setFloats((previous) => [...previous.slice(-4), ...withIds]);
      for (const item of withIds) {
        const timeoutId = window.setTimeout(() => {
          timeoutIdsRef.current.delete(timeoutId);
          setFloats((previous) => previous.filter((float) => float.id !== item.id));
        }, 900);
        timeoutIdsRef.current.add(timeoutId);
      }
    },
    [],
  );

  const handleEvents = useCallback(
    (events: GatosEvent[]) => {
      if (events.length === 0) return;
      const clearEvent = events.find((event) => event.type === "clear");
      const created: Array<{
        x: number;
        y: number;
        text: string;
        kind: "lock" | "clear" | "overflow";
      }> = [];
      let hasOverflow = false;
      let hasFinish = false;
      for (const event of events) {
        if (event.type === "move") {
          if (soundEnabledRef.current) sound.move();
        } else if (event.type === "rotate") {
          if (soundEnabledRef.current) sound.rotate();
        } else if (event.type === "mirror") {
          if (soundEnabledRef.current) sound.mirror();
        } else if (event.type === "lock") {
          const x = Math.min(85, Math.max(15, ((event.x + 1.5) / GATOS_COLS) * 100));
          const y = Math.min(85, Math.max(15, (event.y / GATOS_ROWS) * 100));
          const bubbleX = Math.min(70, Math.max(30, ((event.x + 1.5) / GATOS_COLS) * 100));
          const bubbleY = Math.min(85, Math.max(25, ((event.y + 1) / GATOS_ROWS) * 100));
          showBubble({
            cat: event.cat,
            phrase: event.phrase,
            x: bubbleX,
            y: bubbleY,
            kind: "cat",
          });
          if (!clearEvent) {
            created.push({ x, y, text: messages.lockFloat(event.points), kind: "lock" });
          }
        } else if (event.type === "clear") {
          created.push({
            x: 50,
            y: 42,
            text: messages.clearFloat(event.lines, event.points),
            kind: "clear",
          });
        } else if (event.type === "overflow") {
          hasOverflow = true;
          showBubble({ cat: null, phrase: 0, x: 50, y: 38, kind: "overflow" });
          if (shakeTimeoutRef.current !== null) window.clearTimeout(shakeTimeoutRef.current);
          setShaking(true);
          shakeTimeoutRef.current = window.setTimeout(() => {
            shakeTimeoutRef.current = null;
            setShaking(false);
          }, 420);
        } else if (event.type === "finish") {
          hasFinish = true;
        }
      }
      addFloats(created);
      if (soundEnabledRef.current) {
        if (clearEvent) sound.clear(clearEvent.lines);
        else if (events.some((event) => event.type === "lock")) sound.lock();
        if (hasOverflow) sound.overflow();
        if (hasFinish) sound.finish();
      }
    },
    [addFloats, messages, showBubble, sound],
  );

  const applyResult = useCallback(
    (result: { state: GatosState; events: GatosEvent[] }) => {
      if (result.state === stateRef.current && result.events.length === 0) return;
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
        pausedRef.current = false;
        setPaused(false);
        callbacksRef.current.onRunFinished(resultOfGatos(result.state));
      }
    },
    [handleEvents],
  );

  useEffect(() => {
    if (state.status !== "playing") return;
    let frame = 0;
    const loop = () => {
      const now = performance.now();
      if (now - lastClockRef.current >= 250) {
        lastClockRef.current = now;
        setClockNow(now);
      }
      if (!pausedRef.current) {
        const result = tickGatos(stateRef.current, now, rngRef.current);
        if (result.state !== stateRef.current) applyResult(result);
      }
      if (stateRef.current.status === "playing") {
        frame = window.requestAnimationFrame(loop);
      }
    };
    frame = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(frame);
  }, [applyResult, state.status]);

  const launchRun = useCallback(() => {
    for (const timeoutId of timeoutIdsRef.current) window.clearTimeout(timeoutId);
    timeoutIdsRef.current.clear();
    if (bubbleTimeoutRef.current !== null) window.clearTimeout(bubbleTimeoutRef.current);
    if (shakeTimeoutRef.current !== null) window.clearTimeout(shakeTimeoutRef.current);
    bubbleTimeoutRef.current = null;
    shakeTimeoutRef.current = null;
    setFloats([]);
    setBubble(null);
    setShaking(false);
    setPaused(false);
    pausedRef.current = false;
    setShareStatus("idle");
    finishReportedRef.current = false;
    bestAtStartRef.current = bestScore;
    if (soundEnabledRef.current) sound.start();
    const now = performance.now();
    rngRef.current = Math.random;
    const next = startGatos(now, rngRef.current);
    stateRef.current = next;
    setState(next);
    lastClockRef.current = now;
    setClockNow(now);
  }, [bestScore, sound]);

  const startRun = useCallback(() => {
    if (startingRef.current) return;
    setStartError(false);
    const begin = callbacksRef.current.onRunStarted();
    if (begin && typeof begin.then === "function") {
      startingRef.current = true;
      setStarting(true);
      void begin
        .then(() => {
          startingRef.current = false;
          setStarting(false);
          launchRun();
        })
        .catch(() => {
          startingRef.current = false;
          setStarting(false);
          setStartError(true);
        });
      return;
    }
    launchRun();
  }, [launchRun]);

  const togglePause = useCallback(() => {
    if (stateRef.current.status !== "playing") return;
    const next = !pausedRef.current;
    pausedRef.current = next;
    setPaused(next);
    if (!next) {
      const now = performance.now();
      const current = stateRef.current;
      const resumed = { ...current, lastDropAt: now };
      stateRef.current = resumed;
      setState(resumed);
      lastClockRef.current = now;
      setClockNow(now);
    }
  }, []);

  const move = useCallback(
    (dx: number) => {
      if (stateRef.current.status !== "playing" || pausedRef.current) return;
      applyResult(moveGatos(stateRef.current, dx));
    },
    [applyResult],
  );

  const rotate = useCallback(() => {
    if (stateRef.current.status !== "playing" || pausedRef.current) return;
    applyResult(rotateGatos(stateRef.current));
  }, [applyResult]);

  const mirror = useCallback(() => {
    if (stateRef.current.status !== "playing" || pausedRef.current) return;
    applyResult(mirrorGatos(stateRef.current));
  }, [applyResult]);

  const softDrop = useCallback(() => {
    if (stateRef.current.status !== "playing" || pausedRef.current) return;
    applyResult(dropGatos(stateRef.current, performance.now(), rngRef.current));
  }, [applyResult]);

  const hardDrop = useCallback(() => {
    if (stateRef.current.status !== "playing" || pausedRef.current) return;
    applyResult(hardDropGatos(stateRef.current, performance.now(), rngRef.current));
  }, [applyResult]);

  const finishRun = useCallback(() => {
    if (stateRef.current.status !== "playing") return;
    pausedRef.current = false;
    setPaused(false);
    applyResult(finishGatos(stateRef.current, performance.now(), "manual"));
  }, [applyResult]);

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)
      ) {
        return;
      }
      if (stateRef.current.status !== "playing") return;
      const key = event.key;
      if (key === "p" || key === "P" || key === "Escape") {
        event.preventDefault();
        togglePause();
        return;
      }
      if (pausedRef.current) {
        if (key === " " || key.startsWith("Arrow")) event.preventDefault();
        return;
      }
      if (key === "ArrowLeft") {
        event.preventDefault();
        move(-1);
      } else if (key === "ArrowRight") {
        event.preventDefault();
        move(1);
      } else if (key === "ArrowDown") {
        event.preventDefault();
        softDrop();
      } else if (key === "ArrowUp" || key === "x" || key === "X") {
        if (event.repeat) return;
        event.preventDefault();
        rotate();
      } else if (key === "m" || key === "M") {
        if (event.repeat) return;
        event.preventDefault();
        mirror();
      } else if (key === " ") {
        if (event.repeat) return;
        event.preventDefault();
        hardDrop();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [hardDrop, mirror, move, rotate, softDrop, togglePause]);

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

  const elapsedMs =
    state.status === "playing"
      ? Math.max(0, (clockNow || state.startedAt) - state.startedAt)
      : state.status === "finished"
        ? Math.max(0, state.finishedAt - state.startedAt)
        : 0;
  const elapsedSeconds = Math.max(0, Math.floor(elapsedMs / 1_000));
  const elapsedLabel = `${Math.floor(elapsedSeconds / 60)}:${String(elapsedSeconds % 60).padStart(2, "0")}`;
  const shownBest = Math.max(bestScore, state.score);
  const isNewRecord =
    state.status === "finished" && state.score > 0 && state.score > bestAtStartRef.current;
  const missing = Math.max(0, goal - state.score);
  const lives = Math.max(0, GATOS_MAX_MISTAKES - state.mistakes);
  const activeCopy = state.active ? (messages.cats[state.active.cat] ?? messages.cats[0]) : null;
  const bubbleCopy =
    bubble && bubble.kind === "cat" && bubble.cat !== null
      ? (messages.cats[bubble.cat] ?? messages.cats[0])
      : null;
  const bubbleLine = bubbleCopy && bubble ? (bubbleCopy.lines[bubble.phrase] ?? "") : "";
  const finishReasonText =
    state.finishReason === "mistakes"
      ? messages.finishMistakes
      : state.finishReason === "time"
        ? messages.finishTime
        : messages.finishManual;
  const activeCells = new Map<number, number>();
  if (state.active && state.status === "playing") {
    for (const cell of gatosPieceCells(
      state.active.cat,
      state.active.rotation,
      state.active.mirrored,
    )) {
      const x = state.active.x + cell.x;
      const y = state.active.y + cell.y;
      if (x >= 0 && x < GATOS_COLS && y >= 0 && y < GATOS_ROWS) {
        activeCells.set(y * GATOS_COLS + x, state.active.cat);
      }
    }
  }
  const controlsDisabled = state.status !== "playing" || paused;

  return (
    <section
      className="surface-card mx-auto w-full max-w-2xl p-4 sm:p-6"
      aria-labelledby="gatos-title"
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
            id="gatos-title"
            className="mt-1 flex items-center gap-2 text-2xl font-black sm:text-3xl"
          >
            <Cat className="h-6 w-6 text-primary" />
            {messages.title}
          </h1>

          <p className="mt-1 max-w-lg text-sm text-muted-foreground">{messages.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2">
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
            data-testid="gatos-sound"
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
            <div className="rounded-xl border border-border/60 bg-muted/30">
              <div className="flex items-center justify-between gap-3 px-4 py-2.5">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    {messages.score}
                  </p>

                  <p className="text-2xl font-black tabular-nums" data-testid="gatos-score">
                    {state.score}
                  </p>
                </div>

                <div className="min-w-0 text-center">
                  {state.combo >= 2 ? (
                    <span
                      className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-1 text-sm font-bold text-amber-600 dark:text-amber-400"
                      data-testid="gatos-combo"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      {messages.combo(state.combo)}
                    </span>
                  ) : (
                    <span className="text-xs text-muted-foreground">{messages.goal(goal)}</span>
                  )}
                </div>

                <div className="text-right">
                  <p className="flex items-center justify-end gap-1 text-xs font-semibold tabular-nums text-foreground">
                    <Timer className="h-3.5 w-3.5 text-primary" />

                    <span data-testid="gatos-time">{messages.time(elapsedLabel)}</span>
                  </p>

                  <p className="mt-0.5 text-xs text-muted-foreground" data-testid="gatos-best">
                    {shownBest > 0 ? messages.best(shownBest) : messages.noBest}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-border/50 px-4 py-1.5 text-xs text-muted-foreground">
                <span className="flex flex-wrap items-center gap-x-2">
                  <span>{messages.linesCount(state.lines)}</span>
                  {state.score >= goal ? (
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                      {messages.goalReached}
                    </span>
                  ) : null}
                </span>

                <span
                  className="flex items-center gap-0.5"
                  data-testid="gatos-lives"
                  data-lives={lives}
                  aria-label={messages.livesLabel(lives)}
                >
                  {Array.from({ length: GATOS_MAX_MISTAKES }, (_, index) => (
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
          </div>

          <div className="mt-3 flex min-h-10 flex-wrap items-center justify-between gap-2">
            {state.status === "playing" && state.active && activeCopy ? (
              <div
                className="flex min-w-0 items-center gap-2"
                data-testid="gatos-current-cat"
                data-cat={state.active.cat}
              >
                <span className="h-9 w-9 shrink-0">
                  <GatosCatFace cat={state.active.cat} />
                </span>

                <div className="min-w-0">
                  <p className="truncate text-xs font-bold leading-tight">
                    <span className="text-muted-foreground">{messages.currentCatLabel}: </span>

                    <span data-testid="gatos-cat-name">{activeCopy.name}</span>
                  </p>

                  <p className="truncate text-[11px] text-muted-foreground">{activeCopy.persona}</p>
                </div>
              </div>
            ) : (
              <p className="text-xs font-semibold text-muted-foreground">
                {state.status === "finished" ? messages.finishTitle : messages.startTitle}
              </p>
            )}
            {state.status === "playing" ? (
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="gap-1 px-2"
                  onClick={(event) => {
                    event.currentTarget.blur();
                    togglePause();
                  }}
                  data-testid="gatos-pause"
                >
                  {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                  {paused ? messages.resumeButton : messages.pauseButton}
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="gap-1 px-2"
                  onClick={finishRun}
                  data-testid="gatos-finish-button"
                >
                  <Square className="h-3 w-3" />
                  {messages.finishButton}
                </Button>
              </div>
            ) : null}
          </div>

          <div className="relative mx-auto mt-2 w-full max-w-[250px] sm:max-w-[310px]">
            <div
              className={cn(
                "gatos-board relative overflow-hidden rounded-xl border-2 border-border/70 bg-muted/40 p-1",
                shaking && "gatos-shake",
              )}
              data-testid="gatos-board"
              data-status={state.status}
              data-score={state.score}
              data-lines={state.lines}
              data-mistakes={state.mistakes}
              data-paused={paused ? "true" : "false"}
              data-active-cat={state.active?.cat ?? ""}
              data-active-x={state.active?.x ?? ""}
              data-active-y={state.active?.y ?? ""}
              data-active-rotation={state.active?.rotation ?? ""}
              data-active-mirrored={state.active?.mirrored ? "true" : "false"}
              role="group"
              aria-label={messages.arenaLabel}
            >
              {Array.from({ length: GATOS_COLS * GATOS_ROWS }, (_, index) => {
                const y = Math.floor(index / GATOS_COLS);
                const x = index % GATOS_COLS;
                const activeCat = activeCells.get(index);
                const boardCat = state.board[y]?.[x] ?? -1;
                const cat = activeCat ?? boardCat;
                return (
                  <div
                    key={index}
                    data-testid="gatos-cell"
                    data-cat={cat >= 0 ? cat : "empty"}
                    data-active={activeCat !== undefined ? "true" : undefined}
                    className={cn(
                      "gatos-cell grid place-items-center rounded-[3px]",
                      activeCat !== undefined && "gatos-cell-active",
                    )}
                  >
                    {cat >= 0 ? <GatosCatFace cat={cat} /> : null}
                  </div>
                );
              })}

              {floats.map((float) => (
                <span
                  key={float.id}
                  className={cn(
                    "gatos-float absolute z-30 text-sm font-black drop-shadow-sm",
                    float.kind === "clear" && "text-amber-600 dark:text-amber-400",
                    float.kind === "lock" && "text-emerald-600 dark:text-emerald-400",
                    float.kind === "overflow" && "text-destructive",
                  )}
                  style={{
                    "--gatos-x": `${float.x}%`,
                    "--gatos-y": `${float.y}%`,
                  }}
                >
                  {float.text}
                </span>
              ))}

              {bubble ? (
                <div
                  role="status"
                  aria-live="polite"
                  className="gatos-bubble z-20"
                  data-testid="gatos-bubble"
                  data-kind={bubble.kind}
                  data-cat={bubble.cat ?? ""}
                  style={{
                    "--gatos-bubble-x": `${bubble.x}%`,
                    "--gatos-bubble-y": `${bubble.y}%`,
                  }}
                >
                  {bubble.kind === "cat" && bubbleCopy ? (
                    <>
                      <span className="mb-0.5 flex items-center gap-1">
                        <span className="h-4 w-4 shrink-0">
                          <GatosCatFace cat={bubble.cat ?? 0} />
                        </span>

                        <span className="text-[10px] font-black uppercase tracking-wide text-primary">
                          {bubbleCopy.name}
                        </span>
                      </span>

                      <span className="block text-xs font-bold leading-snug text-foreground">
                        {bubbleLine}
                      </span>
                    </>
                  ) : (
                    <span className="block text-xs font-bold leading-snug text-destructive">
                      {messages.overflowBubble(lossPerMistakeLabel)}
                    </span>
                  )}
                </div>
              ) : null}

              {state.status === "idle" ? (
                <div
                  className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-1.5 overflow-y-auto rounded-lg bg-background/94 p-3 text-center backdrop-blur-sm"
                  data-testid="gatos-start-overlay"
                >
                  <div className="flex items-center gap-0.5" aria-hidden="true">
                    {messages.cats.map((catCopy, index) => (
                      <span key={catCopy.name} className="h-6 w-6">
                        <GatosCatFace cat={index} />
                      </span>
                    ))}
                  </div>

                  <h2 className="text-lg font-bold">{messages.startTitle}</h2>

                  <p className="max-w-xs text-[11px] leading-snug text-muted-foreground">
                    {messages.startDescription(lossPerMistakeLabel)}
                  </p>

                  <p className="max-w-xs text-[10px] text-muted-foreground">{messages.startCats}</p>

                  <Button
                    type="button"
                    size="lg"
                    className="mt-0.5 gap-2"
                    disabled={starting}
                    onClick={startRun}
                    data-testid="gatos-start"
                  >
                    <Play className="h-4 w-4" />
                    {starting ? messages.starting : messages.startButton}
                  </Button>

                  <p className="max-w-xs text-[10px] leading-snug text-muted-foreground">
                    {messages.keyboardHint}
                  </p>
                  {startError ? (
                    <p role="alert" className="max-w-xs text-[11px] text-destructive">
                      {messages.startError}
                    </p>
                  ) : null}
                </div>
              ) : null}

              {paused && state.status === "playing" ? (
                <div
                  className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 rounded-lg bg-background/92 p-4 text-center backdrop-blur-sm"
                  data-testid="gatos-pause-overlay"
                >
                  <Pause className="h-7 w-7 text-primary" />

                  <h2 className="text-lg font-bold">{messages.pausedTitle}</h2>

                  <p className="max-w-xs text-xs text-muted-foreground">
                    {messages.pausedDescription}
                  </p>

                  <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
                    <Button
                      type="button"
                      className="gap-2"
                      onClick={togglePause}
                      data-testid="gatos-resume"
                    >
                      <Play className="h-4 w-4" />
                      {messages.resumeButton}
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      onClick={finishRun}
                      data-testid="gatos-end-now"
                    >
                      {messages.finishButton}
                    </Button>
                  </div>
                </div>
              ) : null}

              {state.status === "finished" ? (
                <div
                  className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-1 overflow-y-auto rounded-lg bg-background/94 p-2.5 text-center backdrop-blur-sm sm:p-4"
                  data-testid="gatos-finish"
                >
                  <p className="text-[10px] font-bold uppercase tracking-widest text-primary">
                    {messages.finishTitle}
                  </p>

                  <p
                    className="text-4xl font-black leading-none tabular-nums"
                    data-testid="gatos-final-score"
                  >
                    {state.score}
                  </p>

                  <p className="text-[11px] text-muted-foreground">
                    {messages.finalScore(state.score, goal)}
                  </p>

                  <p className="text-[10px] text-muted-foreground">{finishReasonText}</p>
                  {isNewRecord ? (
                    <p className="flex items-center gap-1 text-xs font-bold text-amber-500">
                      <Trophy className="h-3.5 w-3.5" />
                      {messages.newRecord}
                    </p>
                  ) : null}

                  <dl className="mt-1 grid grid-cols-4 gap-x-2 gap-y-0.5 text-[10px]">
                    <div>
                      <dt className="text-muted-foreground">{messages.linesLabel}</dt>

                      <dd className="font-semibold">{state.lines}</dd>
                    </div>

                    <div>
                      <dt className="text-muted-foreground">{messages.piecesLabel}</dt>

                      <dd className="font-semibold">{state.pieces}</dd>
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
                    className="mt-1 w-full max-w-xs space-y-0.5 rounded-lg border border-border/60 bg-muted/40 px-2.5 py-1.5 text-[10px] leading-snug"
                    data-testid="gatos-reward"
                    data-reward-status={reward}
                  >
                    <p className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">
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
                          data-testid="gatos-reward-retry"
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
                        data-testid="gatos-record-bonus"
                        className="font-semibold text-amber-600 dark:text-amber-400"
                      >
                        {messages.recordBonus(recordBonusLabel)}
                      </p>
                    ) : null}

                    {reward !== "login" ? (
                      <div
                        className="border-t border-border/50 pt-0.5"
                        data-testid="gatos-loss"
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
                      data-testid="gatos-again"
                    >
                      <RotateCcw className="h-4 w-4" />
                      {messages.playAgain}
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      className="gap-2"
                      onClick={() => void shareRun()}
                      data-testid="gatos-share"
                    >
                      <Share2 className="h-4 w-4" />
                      {messages.shareButton}
                    </Button>
                  </div>

                  {shareStatus !== "idle" ? (
                    <p
                      aria-live="polite"
                      className="text-[10px] text-muted-foreground"
                      data-testid="gatos-share-status"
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

          <div className="mx-auto mt-3 grid max-w-[250px] grid-cols-5 gap-1 sm:max-w-[310px] sm:gap-2">
            <Button
              type="button"
              variant="outline"
              className="h-auto min-h-11 flex-col gap-0.5 px-0.5 py-1.5"
              disabled={controlsDisabled}
              onClick={() => move(-1)}
              data-testid="gatos-left"
            >
              <ChevronLeft className="h-4 w-4" />

              <span className="text-[9px] font-semibold sm:text-[10px]">
                {messages.controlLeft}
              </span>
            </Button>

            <Button
              type="button"
              variant="outline"
              className="h-auto min-h-11 flex-col gap-0.5 px-0.5 py-1.5"
              disabled={controlsDisabled}
              onClick={rotate}
              data-testid="gatos-rotate"
            >
              <RotateCw className="h-4 w-4" />

              <span className="text-[9px] font-semibold sm:text-[10px]">
                {messages.controlRotate}
              </span>
            </Button>

            <Button
              type="button"
              variant="outline"
              className="h-auto min-h-11 flex-col gap-0.5 px-0.5 py-1.5"
              disabled={controlsDisabled}
              onClick={mirror}
              data-testid="gatos-mirror"
            >
              <FlipHorizontal2 className="h-4 w-4" />

              <span className="text-[9px] font-semibold sm:text-[10px]">
                {messages.controlMirror}
              </span>
            </Button>

            <Button
              type="button"
              variant="outline"
              className="h-auto min-h-11 flex-col gap-0.5 px-0.5 py-1.5"
              disabled={controlsDisabled}
              onClick={() => move(1)}
              data-testid="gatos-right"
            >
              <ChevronRight className="h-4 w-4" />

              <span className="text-[9px] font-semibold sm:text-[10px]">
                {messages.controlRight}
              </span>
            </Button>

            <Button
              type="button"
              variant="outline"
              className="h-auto min-h-11 flex-col gap-0.5 px-0.5 py-1.5"
              disabled={controlsDisabled}
              onClick={hardDrop}
              data-testid="gatos-hard-drop"
            >
              <ChevronDown className="h-4 w-4" />

              <span className="text-[9px] font-semibold sm:text-[10px]">
                {messages.controlHardDrop}
              </span>
            </Button>
          </div>
        </>
      ) : null}
    </section>
  );
}
