import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  ChevronLeft,
  Heart,
  Play,
  Puzzle,
  RotateCcw,
  Share2,
  Sparkles,
  Square,
  Timer,
  Trophy,
  Volume2,
  VolumeX,
} from "lucide-react";

import { createQuebraCabecaSound } from "../../../lib/games/quebra-cabeca-sound.js";
import {
  QUEBRA_CABECA_DURATION_MS,
  QUEBRA_CABECA_MAX_MISTAKES,
  finishQuebraCabeca,
  idleQuebraCabeca,
  resultOfQuebraCabeca,
  slideQuebraCabeca,
  slideQuebraCabecaDirection,
  startQuebraCabeca,
  tickQuebraCabeca,
} from "../../../lib/games/quebra-cabeca.js";
import { cn } from "../../../lib/utils.js";
import { useMessages } from "../../../messages/messages-context.js";
import type { QuebraCabecaEvent } from "../../../types/domain/games/quebra-cabeca-event.js";
import type { QuebraCabecaProps } from "../../../types/domain/games/quebra-cabeca-props.js";
import type { QuebraCabecaRng } from "../../../types/domain/games/quebra-cabeca-rng.js";
import type { QuebraCabecaState } from "../../../types/domain/games/quebra-cabeca-state.js";
import { AppLink } from "../../../ui/app-link.js";
import { Button } from "../../../ui/button.js";

/**
 * Quebra-cabeça deslizante: toque nas peças vizinhas do espaço vazio (ou use as setas do teclado)
 * para deixar os números em ordem. Quadros 3×3 valem 200 pontos e 4×4 valem 400; estourar o limite
 * de jogadas custa uma vida (até 3) e 1 faísca. O motor puro vive em lib/games/quebra-cabeca.ts.
 */
export function QuebraCabeca({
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
}: QuebraCabecaProps) {
  const messages = useMessages().quebraCabeca;
  const [state, setState] = useState<QuebraCabecaState>(() => idleQuebraCabeca());
  const stateRef = useRef(state);
  const rngRef = useRef<QuebraCabecaRng>(Math.random);
  const sound = useMemo(() => createQuebraCabecaSound(), []);
  const soundEnabledRef = useRef(soundEnabled);
  const callbacksRef = useRef({ onRunStarted, onRunFinished });
  const finishReportedRef = useRef(false);
  const bestAtStartRef = useRef(bestScore);
  const [floats, setFloats] = useState<
    Array<{ id: number; kind: "board" | "fail"; points: number }>
  >([]);
  const floatIdRef = useRef(1);
  const timeoutIdsRef = useRef<Set<number>>(new Set());
  const [flash, setFlash] = useState<{ kind: "good" | "bad"; id: number } | null>(null);
  const flashIdRef = useRef(1);
  const flashTimeoutRef = useRef<number | null>(null);
  const [lastTile, setLastTile] = useState<number | null>(null);
  const lastTileTimeoutRef = useRef<number | null>(null);
  const [bump, setBump] = useState<{ id: number; index: number } | null>(null);
  const bumpIdRef = useRef(1);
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
      if (lastTileTimeoutRef.current !== null) window.clearTimeout(lastTileTimeoutRef.current);
    };
  }, []);

  const handleEvents = useCallback(
    (events: QuebraCabecaEvent[]) => {
      if (events.length === 0) return;
      const created: Array<{ id: number; kind: "board" | "fail"; points: number }> = [];
      let flashKind: "good" | "bad" | null = null;
      for (const event of events) {
        if (event.type === "slide") {
          if (soundEnabledRef.current) sound.slide();
          setLastTile(event.tile);
          if (lastTileTimeoutRef.current !== null) {
            window.clearTimeout(lastTileTimeoutRef.current);
          }
          lastTileTimeoutRef.current = window.setTimeout(() => {
            lastTileTimeoutRef.current = null;
            setLastTile(null);
          }, 220);
        } else if (event.type === "solve") {
          if (soundEnabledRef.current) sound.solve();
          setLastTile(null);
          flashKind = "good";
          created.push({
            id: floatIdRef.current++,
            kind: "board",
            points: event.points,
          });
        } else if (event.type === "fail") {
          if (soundEnabledRef.current) sound.fail();
          setLastTile(null);
          flashKind = "bad";
          created.push({ id: floatIdRef.current++, kind: "fail", points: 0 });
        } else if (event.type === "finish") {
          if (soundEnabledRef.current) sound.finish();
        }
      }
      if (flashKind) {
        setFlash({ kind: flashKind, id: flashIdRef.current++ });
        if (flashTimeoutRef.current !== null) window.clearTimeout(flashTimeoutRef.current);
        flashTimeoutRef.current = window.setTimeout(() => {
          flashTimeoutRef.current = null;
          setFlash(null);
        }, 360);
      }
      if (created.length === 0) return;
      setFloats((previous) => [...previous.slice(-4), ...created]);
      for (const item of created) {
        const timeoutId = window.setTimeout(() => {
          timeoutIdsRef.current.delete(timeoutId);
          setFloats((previous) => previous.filter((float) => float.id !== item.id));
        }, 760);
        timeoutIdsRef.current.add(timeoutId);
      }
    },
    [sound],
  );

  const applyResult = useCallback(
    (result: { state: QuebraCabecaState; events: QuebraCabecaEvent[] }) => {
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
        callbacksRef.current.onRunFinished(resultOfQuebraCabeca(result.state));
      }
    },
    [handleEvents],
  );

  useEffect(() => {
    if (state.status !== "playing") return;
    let frame = 0;
    const loop = () => {
      const result = tickQuebraCabeca(stateRef.current, performance.now());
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
      if (lastTileTimeoutRef.current !== null) {
        window.clearTimeout(lastTileTimeoutRef.current);
        lastTileTimeoutRef.current = null;
      }
      setFloats([]);
      setFlash(null);
      setLastTile(null);
      setBump(null);
      setShareStatus("idle");
      finishReportedRef.current = false;
      bestAtStartRef.current = bestScore;
      if (soundEnabledRef.current) sound.start();
      const now = performance.now();
      rngRef.current = Math.random;
      const next = startQuebraCabeca(now, rngRef.current);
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

  const finishRun = useCallback(() => {
    if (stateRef.current.status !== "playing") return;
    applyResult(finishQuebraCabeca(stateRef.current, performance.now()));
  }, [applyResult]);

  const handleTileClick = useCallback(
    (index: number) => {
      if (stateRef.current.status !== "playing") return;
      const result = slideQuebraCabeca(stateRef.current, index, performance.now(), rngRef.current);
      if (result.state === stateRef.current) {
        if (soundEnabledRef.current) sound.bump();
        const id = bumpIdRef.current++;
        setBump({ id, index });
        const timeoutId = window.setTimeout(() => {
          timeoutIdsRef.current.delete(timeoutId);
          setBump((current) => (current?.id === id ? null : current));
        }, 260);
        timeoutIdsRef.current.add(timeoutId);
        return;
      }
      applyResult(result);
    },
    [applyResult, sound],
  );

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
      const direction =
        event.key === "ArrowUp"
          ? "up"
          : event.key === "ArrowDown"
            ? "down"
            : event.key === "ArrowLeft"
              ? "left"
              : event.key === "ArrowRight"
                ? "right"
                : null;
      if (!direction) return;
      event.preventDefault();
      const result = slideQuebraCabecaDirection(
        stateRef.current,
        direction,
        performance.now(),
        rngRef.current,
      );
      if (result.state === stateRef.current) {
        if (soundEnabledRef.current) sound.bump();
        return;
      }
      applyResult(result);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [applyResult, sound]);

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
      ? Math.min(QUEBRA_CABECA_DURATION_MS, Math.max(0, state.lastTickAt - state.startedAt))
      : state.status === "finished"
        ? Math.min(QUEBRA_CABECA_DURATION_MS, Math.max(0, state.finishedAt - state.startedAt))
        : 0;
  const elapsedSeconds = Math.max(0, Math.floor(elapsedMs / 1_000));
  const elapsedLabel = `${Math.floor(elapsedSeconds / 60)}:${String(elapsedSeconds % 60).padStart(2, "0")}`;
  const progressRatio = Math.min(1, elapsedMs / QUEBRA_CABECA_DURATION_MS);
  const shownBest = Math.max(bestScore, state.score);
  const isNewRecord =
    state.status === "finished" && state.score > 0 && state.score > bestAtStartRef.current;
  const missing = Math.max(0, goal - state.score);
  const lives = Math.max(0, QUEBRA_CABECA_MAX_MISTAKES - state.mistakes);
  const playing = state.status === "playing";
  const movesLeft = Math.max(0, state.moveLimit - state.moves);
  const finishHeadline =
    state.finishReason === "time"
      ? messages.finishTime
      : state.finishReason === "mistakes"
        ? messages.finishMistakes
        : messages.finishManual;

  return (
    <section
      className="surface-card mx-auto w-full max-w-2xl p-4 sm:p-6"
      aria-labelledby="quebra-cabeca-title"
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
            id="quebra-cabeca-title"
            className="mt-1 flex items-center gap-2 text-2xl font-black sm:text-3xl"
          >
            <Puzzle className="h-6 w-6 text-primary" />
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
              data-testid="quebra-finish-button"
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
            data-testid="quebra-sound"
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

                <p className="text-2xl font-black tabular-nums" data-testid="quebra-score">
                  {state.score}
                </p>
              </div>

              <div className="min-w-0 text-center">
                <span
                  className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-bold text-primary"
                  data-testid="quebra-board"
                >
                  <Puzzle className="h-3 w-3" />
                  {messages.boardLabel(state.boards + 1)}
                </span>
              </div>

              <div className="text-right">
                <p className="flex items-center justify-end gap-1 text-xs font-semibold tabular-nums text-foreground">
                  <Timer className="h-3.5 w-3.5 text-primary" />

                  <span data-testid="quebra-time">{messages.time(elapsedLabel)}</span>
                </p>

                <p className="mt-0.5 text-xs text-muted-foreground" data-testid="quebra-best">
                  {shownBest > 0 ? messages.best(shownBest) : messages.noBest}
                </p>
              </div>
            </div>

            <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted" aria-hidden="true">
              <span
                className="quebra-progress-fill block h-full rounded-full bg-primary"
                style={{ "--quebra-progress": progressRatio.toFixed(3) }}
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
                data-testid="quebra-lives"
                data-lives={lives}
                aria-label={messages.livesLabel(lives)}
              >
                {Array.from({ length: QUEBRA_CABECA_MAX_MISTAKES }, (_, index) => (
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
            <div className="mb-2 flex items-center justify-between gap-2 text-[11px] font-semibold text-muted-foreground">
              <span data-testid="quebra-size">{messages.sizeLabel(state.size)}</span>

              <span
                className={cn(
                  "tabular-nums",
                  playing && movesLeft <= 6 && "font-bold text-destructive",
                )}
                data-testid="quebra-moves"
              >
                {messages.movesLabel(state.moves, state.moveLimit)}
              </span>
            </div>

            <div
              role="application"
              tabIndex={0}
              aria-label={messages.arenaLabel}
              data-testid="quebra-arena"
              data-status={state.status}
              data-size={state.size}
              data-empty={state.empty}
              data-moves={state.moves}
              data-move-limit={state.moveLimit}
              data-boards={state.boards}
              data-mistakes={state.mistakes}
              data-score={state.score}
              data-finish-reason={state.finishReason ?? ""}
              className={cn(
                "quebra-arena relative aspect-square w-full touch-manipulation select-none overflow-hidden rounded-2xl border-2 border-border outline-none focus-visible:ring-2 focus-visible:ring-primary",
                flash?.kind === "good" && "quebra-arena-good",
                flash?.kind === "bad" && "quebra-arena-bad",
              )}
            >
              <span aria-hidden="true" className="quebra-backdrop" />

              <div
                className="quebra-cells absolute inset-0 grid gap-1.5 p-2 sm:gap-2 sm:p-3"
                style={{ "--quebra-size": String(state.size) }}
              >
                {state.tiles.map((tile, index) => {
                  if (tile === 0) {
                    return (
                      <span
                        key={index}
                        aria-hidden="true"
                        data-testid="quebra-hole"
                        className="quebra-hole"
                      />
                    );
                  }
                  const size = state.size;
                  const tileRow = Math.floor(index / size);
                  const tileCol = index % size;
                  const emptyRow = Math.floor(state.empty / size);
                  const emptyCol = state.empty % size;
                  const movable = Math.abs(tileRow - emptyRow) + Math.abs(tileCol - emptyCol) === 1;
                  return (
                    <button
                      key={index}
                      type="button"
                      data-testid="quebra-tile"
                      data-index={index}
                      data-tile={tile}
                      tabIndex={playing ? 0 : -1}
                      aria-label={messages.tileLabel(tile)}
                      onClick={() => handleTileClick(index)}
                      className={cn(
                        "quebra-tile",
                        size === 4 ? "text-xl sm:text-2xl" : "text-2xl sm:text-3xl",
                        playing && movable && "quebra-tile-movable",
                        lastTile === tile && "quebra-tile-last",
                        bump?.index === index && "quebra-tile-bump",
                      )}
                    >
                      {tile}
                    </button>
                  );
                })}
              </div>

              {floats.map((float) => (
                <span
                  key={float.id}
                  className={cn(
                    "quebra-float absolute text-sm font-black drop-shadow",
                    float.kind === "fail"
                      ? "text-destructive"
                      : "text-emerald-600 dark:text-emerald-400",
                  )}
                >
                  {float.kind === "fail"
                    ? messages.failFloat
                    : `${messages.boardFloat} ${messages.scoreFloat(float.points)}`}
                </span>
              ))}

              {state.status === "idle" ? (
                <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-2 bg-background/90 p-4 text-center backdrop-blur-sm">
                  <span className="grid h-12 w-12 place-items-center rounded-full bg-primary/15 text-primary">
                    <Puzzle className="h-6 w-6" />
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
                    data-testid="quebra-start"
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
                  data-testid="quebra-finish"
                >
                  <p className="text-[11px] font-bold uppercase tracking-widest text-primary">
                    {finishHeadline}
                  </p>

                  <p
                    className="text-4xl font-black leading-none tabular-nums"
                    data-testid="quebra-final-score"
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
                      <dt className="text-muted-foreground">{messages.boardsStatLabel}</dt>

                      <dd className="font-semibold">{state.boards}</dd>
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
                    data-testid="quebra-reward"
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
                          data-testid="quebra-reward-retry"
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
                        data-testid="quebra-record-bonus"
                        className="font-semibold text-amber-600 dark:text-amber-400"
                      >
                        {messages.recordBonus(recordBonusLabel)}
                      </p>
                    ) : null}

                    {reward !== "login" ? (
                      <div
                        className="border-t border-border/50 pt-0.5"
                        data-testid="quebra-loss"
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
                      data-testid="quebra-again"
                    >
                      <RotateCcw className="h-4 w-4" />
                      {messages.playAgain}
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      className="gap-1.5"
                      onClick={() => void shareRun()}
                      data-testid="quebra-share"
                    >
                      <Share2 className="h-4 w-4" />
                      {messages.shareButton}
                    </Button>
                  </div>

                  {shareStatus !== "idle" ? (
                    <p
                      aria-live="polite"
                      className="text-[10px] text-muted-foreground"
                      data-testid="quebra-share-status"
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
              <div className="mt-3 flex flex-col items-center gap-1">
                <p className="text-center text-[11px] text-muted-foreground">
                  {messages.slideHint}
                </p>

                {movesLeft <= 6 ? (
                  <p
                    className="text-center text-[11px] font-semibold text-destructive"
                    data-testid="quebra-moves-low"
                  >
                    {messages.movesLow(movesLeft)}
                  </p>
                ) : null}
              </div>
            ) : null}
          </div>
        </>
      ) : null}
    </section>
  );
}
