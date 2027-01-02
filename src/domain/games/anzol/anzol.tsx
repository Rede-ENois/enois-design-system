import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  ChevronLeft,
  Fish,
  Heart,
  Play,
  RotateCcw,
  Share2,
  Sparkles,
  Square,
  Timer,
  Trash2,
  Trophy,
  Volume2,
  VolumeX,
} from "lucide-react";

import { createAnzolSound } from "../../../lib/games/anzol-sound.js";
import {
  ANZOL_MAX_MISTAKES,
  finishAnzol,
  hookAnzol,
  idleAnzol,
  resultOfAnzol,
  startAnzol,
  tickAnzol,
} from "../../../lib/games/anzol.js";
import { cn } from "../../../lib/utils.js";
import { useMessages } from "../../../messages/messages-context.js";
import type { AnzolEvent } from "../../../types/domain/games/anzol-event.js";
import type { AnzolProps } from "../../../types/domain/games/anzol-props.js";
import type { AnzolRng } from "../../../types/domain/games/anzol-rng.js";
import type { AnzolSpecies } from "../../../types/domain/games/anzol-species.js";
import type { AnzolState } from "../../../types/domain/games/anzol-state.js";
import { AppLink } from "../../../ui/app-link.js";
import { Button } from "../../../ui/button.js";

const SPECIES_TONES: Record<Exclude<AnzolSpecies, "trash">, string> = {
  common: "text-sky-600 dark:text-sky-400",
  fast: "text-violet-600 dark:text-violet-400",
  golden: "text-amber-500",
};

const BUBBLES = [
  { x: "12%", delay: "0s", size: "10px" },
  { x: "26%", delay: "1.4s", size: "7px" },
  { x: "41%", delay: "0.7s", size: "12px" },
  { x: "63%", delay: "2.1s", size: "8px" },
  { x: "78%", delay: "1.1s", size: "11px" },
  { x: "91%", delay: "0.3s", size: "6px" },
] as const;

/**
 * Anzol: strike when a fish crosses the hook. Trash must be left alone; three mistakes end the
 * run. The pure engine lives in lib/games/anzol.ts; this view owns rAF, sound, animation, HUD,
 * summary, reward and treasury loss states.
 */
export function Anzol({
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
}: AnzolProps) {
  const messages = useMessages().anzol;
  const [state, setState] = useState<AnzolState>(() => idleAnzol());
  const stateRef = useRef(state);
  const rngRef = useRef<AnzolRng>(Math.random);
  const sound = useMemo(() => createAnzolSound(), []);
  const soundEnabledRef = useRef(soundEnabled);
  const callbacksRef = useRef({ onRunStarted, onRunFinished });
  const finishReportedRef = useRef(false);
  const bestAtStartRef = useRef(bestScore);
  const boardRef = useRef<HTMLDivElement | null>(null);
  const [floats, setFloats] = useState<
    Array<{
      id: number;
      kind: "catch" | "perfect" | "golden" | "miss" | "trash" | "escaped";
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
    (events: AnzolEvent[]) => {
      if (events.length === 0) return;
      const created: Array<{
        id: number;
        kind: "catch" | "perfect" | "golden" | "miss" | "trash" | "escaped";
        x: number;
        y: number;
        points: number;
      }> = [];
      for (const event of events) {
        if (event.type === "catch") {
          if (soundEnabledRef.current) sound.catch(event.species, event.perfect, event.combo);
          created.push({
            id: floatIdRef.current++,
            kind: event.perfect ? "perfect" : event.species === "golden" ? "golden" : "catch",
            x: event.x,
            y: event.y,
            points: event.points,
          });
          setFlash({ kind: "good", id: flashIdRef.current++ });
        } else if (event.type === "miss") {
          if (soundEnabledRef.current) {
            if (event.reason === "trash") sound.trash();
            else sound.miss();
          }
          created.push({
            id: floatIdRef.current++,
            kind:
              event.reason === "trash" ? "trash" : event.reason === "escaped" ? "escaped" : "miss",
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
    (result: { state: AnzolState; events: AnzolEvent[] }) => {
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
        callbacksRef.current.onRunFinished(resultOfAnzol(result.state));
      }
    },
    [handleEvents],
  );

  useEffect(() => {
    if (state.status !== "playing") return;
    let frame = 0;
    const loop = () => {
      const now = performance.now();
      const result = tickAnzol(stateRef.current, now, rngRef.current);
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
      const next = startAnzol(now, rngRef.current);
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

  const hookFish = useCallback(() => {
    if (stateRef.current.status !== "playing") return;
    const now = performance.now();
    applyResult(hookAnzol(stateRef.current, now, rngRef.current, boardRef.current?.clientWidth));
  }, [applyResult]);

  const finishRun = useCallback(() => {
    if (stateRef.current.status !== "playing") return;
    const now = performance.now();
    applyResult(finishAnzol(stateRef.current, now));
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
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.key !== " " && event.key !== "Enter") return;
      if (stateRef.current.status !== "playing") return;
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)
      ) {
        return;
      }
      event.preventDefault();
      hookFish();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [hookFish]);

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
  const missing = Math.max(0, goal - state.score);
  const lives = Math.max(0, ANZOL_MAX_MISTAKES - state.misses);

  return (
    <section
      className="surface-card mx-auto w-full max-w-2xl p-4 sm:p-6"
      aria-labelledby="anzol-title"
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
            id="anzol-title"
            className="mt-1 flex items-center gap-2 text-2xl font-black sm:text-3xl"
          >
            <Fish className="h-6 w-6 text-primary" />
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
              data-testid="anzol-finish-button"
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
            data-testid="anzol-sound"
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

                <p className="text-2xl font-black tabular-nums" data-testid="anzol-score">
                  {state.score}
                </p>
              </div>

              <div className="min-w-0 text-center">
                {state.combo >= 2 ? (
                  <span
                    className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-1 text-sm font-bold text-amber-600 dark:text-amber-400"
                    data-testid="anzol-combo"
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

                  <span data-testid="anzol-time">{messages.time(elapsedLabel)}</span>
                </p>

                <p className="mt-0.5 text-xs text-muted-foreground" data-testid="anzol-best">
                  {shownBest > 0 ? messages.best(shownBest) : messages.noBest}
                </p>
              </div>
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
                data-testid="anzol-lives"
                data-lives={lives}
                aria-label={messages.livesLabel(lives)}
              >
                {Array.from({ length: ANZOL_MAX_MISTAKES }, (_, index) => (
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
              data-testid="anzol-board"
              data-status={state.status}
              data-misses={state.misses}
              onPointerDown={hookFish}
              className={cn(
                "anzol-arena relative h-[420px] w-full touch-none select-none overflow-hidden rounded-2xl border-2 border-border bg-card outline-none focus-visible:ring-2 focus-visible:ring-primary sm:h-[480px]",
                state.status === "playing" && "cursor-pointer",
              )}
            >
              {BUBBLES.map((bubble) => (
                <span
                  key={bubble.x}
                  aria-hidden="true"
                  className="anzol-bubble"
                  style={{
                    "--anzol-bubble-x": bubble.x,
                    "--anzol-bubble-delay": bubble.delay,
                    "--anzol-bubble-size": bubble.size,
                  }}
                />
              ))}

              <span className="anzol-line" aria-hidden="true" />

              <span
                data-testid="anzol-hook"
                aria-hidden="true"
                className={cn(
                  "anzol-hook",
                  flash?.kind === "good" && "anzol-hook-good",
                  flash?.kind === "bad" && "anzol-hook-bad",
                )}
              >
                <span className="anzol-hook-core" />
              </span>

              {state.entity ? (
                <span
                  key={state.entity.id}
                  data-testid="anzol-entity"
                  data-species={state.entity.species}
                  data-direction={state.entity.direction}
                  aria-hidden="true"
                  className={cn(
                    "anzol-entity",
                    state.entity.species === "golden" && "anzol-entity-golden",
                  )}
                  style={{
                    "--anzol-x": `${state.entity.x * 100}%`,
                    "--anzol-y": `${state.entity.y * 100}%`,
                    "--anzol-flip": state.entity.direction === 1 ? "-1" : "1",
                  }}
                >
                  {state.entity.species === "trash" ? (
                    <span className="grid h-11 w-11 place-items-center rounded-full border-2 border-slate-500/50 bg-slate-500/20 text-slate-600 shadow-md dark:text-slate-200">
                      <Trash2 className="h-6 w-6" />
                    </span>
                  ) : (
                    <Fish
                      className={cn(
                        "h-12 w-12 drop-shadow-md",
                        SPECIES_TONES[state.entity.species],
                      )}
                    />
                  )}
                </span>
              ) : null}

              {floats.map((float) => (
                <span
                  key={float.id}
                  className={cn(
                    "na-mosca-float absolute text-sm font-black drop-shadow-sm",
                    float.kind === "perfect" || float.kind === "golden"
                      ? "text-amber-500"
                      : float.kind === "catch"
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-destructive",
                  )}
                  style={{
                    "--na-mosca-x": `${float.x * 100}%`,
                    "--na-mosca-y": `${float.y * 100}%`,
                  }}
                >
                  {float.kind === "perfect"
                    ? `${messages.perfectFloat} ${messages.scoreFloat(float.points)}`
                    : float.kind === "golden"
                      ? `${messages.goldenFloat} ${messages.scoreFloat(float.points)}`
                      : float.kind === "catch"
                        ? messages.scoreFloat(float.points)
                        : float.kind === "trash"
                          ? messages.trashFloat
                          : float.kind === "escaped"
                            ? messages.escapedFloat
                            : messages.missFloat}
                </span>
              ))}

              {state.status === "idle" ? (
                <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2.5 bg-background/85 p-5 text-center backdrop-blur-sm">
                  <span className="grid h-14 w-14 place-items-center rounded-full bg-primary/15 text-primary">
                    <Fish className="h-7 w-7" />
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
                    data-testid="anzol-start"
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
                  data-testid="anzol-finish"
                >
                  <p className="text-[11px] font-bold uppercase tracking-widest text-primary">
                    {messages.finishTitle}
                  </p>

                  <p
                    className="text-4xl font-black leading-none tabular-nums"
                    data-testid="anzol-final-score"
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
                      <dt className="text-muted-foreground">{messages.caughtLabel}</dt>

                      <dd className="font-semibold">{state.caught}</dd>
                    </div>

                    <div>
                      <dt className="text-muted-foreground">{messages.perfectsLabel}</dt>

                      <dd className="font-semibold">{state.perfects}</dd>
                    </div>

                    <div>
                      <dt className="text-muted-foreground">{messages.mistakesLabel}</dt>

                      <dd className="font-semibold">{state.misses}</dd>
                    </div>

                    <div>
                      <dt className="text-muted-foreground">{messages.bestLabel}</dt>

                      <dd className="font-semibold tabular-nums">{shownBest}</dd>
                    </div>
                  </dl>

                  <div
                    className="mt-1 w-full max-w-xs space-y-0.5 rounded-lg border border-border/60 bg-muted/40 px-3 py-1.5 text-[11px] leading-snug"
                    data-testid="anzol-reward"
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
                          data-testid="anzol-reward-retry"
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
                        data-testid="anzol-record-bonus"
                        className="font-semibold text-amber-600 dark:text-amber-400"
                      >
                        {messages.recordBonus(recordBonusLabel)}
                      </p>
                    ) : null}

                    {reward !== "login" ? (
                      <div
                        className="border-t border-border/50 pt-0.5"
                        data-testid="anzol-loss"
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
                      data-testid="anzol-again"
                    >
                      <RotateCcw className="h-4 w-4" />
                      {messages.playAgain}
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      className="gap-2"
                      onClick={() => void shareRun()}
                      data-testid="anzol-share"
                    >
                      <Share2 className="h-4 w-4" />
                      {messages.shareButton}
                    </Button>
                  </div>

                  {shareStatus !== "idle" ? (
                    <p
                      aria-live="polite"
                      className="text-[10px] text-muted-foreground"
                      data-testid="anzol-share-status"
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
