import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  Activity,
  ChevronLeft,
  Heart,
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

import { createRitmoSound } from "../../../lib/games/ritmo-sound.js";
import {
  RITMO_APPROACH_MS,
  RITMO_MAX_MISTAKES,
  RITMO_SONG_MS,
  finishRitmo,
  idleRitmo,
  pressRitmo,
  resultOfRitmo,
  startRitmo,
  tickRitmo,
} from "../../../lib/games/ritmo.js";
import { cn } from "../../../lib/utils.js";
import { useMessages } from "../../../messages/messages-context.js";
import type { RitmoEvent } from "../../../types/domain/games/ritmo-event.js";
import type { RitmoLane } from "../../../types/domain/games/ritmo-lane.js";
import type { RitmoProps } from "../../../types/domain/games/ritmo-props.js";
import type { RitmoRng } from "../../../types/domain/games/ritmo-rng.js";
import type { RitmoState } from "../../../types/domain/games/ritmo-state.js";
import { AppLink } from "../../../ui/app-link.js";
import { Button } from "../../../ui/button.js";

const LANES: readonly RitmoLane[] = [0, 1, 2, 3];
const LANE_TONES = [
  "border-fuchsia-700 bg-fuchsia-500",
  "border-sky-700 bg-sky-500",
  "border-amber-600 bg-amber-400",
  "border-emerald-700 bg-emerald-500",
];
const HIT_LINE_PCT = 82;

function laneFromKey(key: string): RitmoLane | null {
  const value = key.toLowerCase();
  if (value === "d" || value === "1") return 0;
  if (value === "f" || value === "2") return 1;
  if (value === "j" || value === "3") return 2;
  if (value === "k" || value === "4") return 3;
  return null;
}

/** Ritmo: notas caem em 4 faixas e você aperta/toca na batida da linha. */
export function Ritmo({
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
}: RitmoProps) {
  const messages = useMessages().ritmo;
  const [state, setState] = useState<RitmoState>(() => idleRitmo());
  const stateRef = useRef(state);
  const rngRef = useRef<RitmoRng>(Math.random);
  const sound = useMemo(() => createRitmoSound(), []);
  const soundEnabledRef = useRef(soundEnabled);
  const callbacksRef = useRef({ onRunStarted, onRunFinished });
  const finishReportedRef = useRef(false);
  const bestAtStartRef = useRef(bestScore);
  const [floats, setFloats] = useState<
    Array<{
      id: number;
      lane: RitmoLane;
      kind: "perfect" | "good" | "miss" | "wrong";
      points: number;
    }>
  >([]);
  const floatIdRef = useRef(1);
  const timeoutIdsRef = useRef<Set<number>>(new Set());
  const [flash, setFlash] = useState<{ lane: RitmoLane; good: boolean } | null>(null);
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
    sound.setEnabled(soundEnabled);
    sound.setActive(soundEnabled && state.status === "playing");
  }, [sound, soundEnabled, state.status]);

  useEffect(() => {
    return () => sound.dispose();
  }, [sound]);

  useEffect(() => {
    const timeouts = timeoutIdsRef.current;
    return () => {
      for (const timeoutId of timeouts) window.clearTimeout(timeoutId);
      timeouts.clear();
      if (flashTimeoutRef.current !== null) window.clearTimeout(flashTimeoutRef.current);
    };
  }, []);

  const handleEvents = useCallback(
    (events: RitmoEvent[]) => {
      if (events.length === 0) return;
      const created: Array<{
        id: number;
        lane: RitmoLane;
        kind: "perfect" | "good" | "miss" | "wrong";
        points: number;
      }> = [];
      for (const event of events) {
        if (event.type === "hit") {
          if (soundEnabledRef.current) sound.hit(event.lane, event.perfect, event.combo);
          created.push({
            id: floatIdRef.current++,
            lane: event.lane,
            kind: event.perfect ? "perfect" : "good",
            points: event.points,
          });
          setFlash({ lane: event.lane, good: true });
        } else if (event.type === "miss") {
          if (soundEnabledRef.current) sound.miss();
          created.push({ id: floatIdRef.current++, lane: event.lane, kind: "miss", points: 0 });
          setFlash({ lane: event.lane, good: false });
        } else if (event.type === "wrong") {
          if (soundEnabledRef.current) sound.wrong();
          created.push({ id: floatIdRef.current++, lane: event.lane, kind: "wrong", points: 0 });
          setFlash({ lane: event.lane, good: false });
        } else if (event.type === "finish") {
          if (soundEnabledRef.current) sound.finish();
        }
      }
      if (flashTimeoutRef.current !== null) window.clearTimeout(flashTimeoutRef.current);
      flashTimeoutRef.current = window.setTimeout(() => {
        flashTimeoutRef.current = null;
        setFlash(null);
      }, 150);
      if (created.length === 0) return;
      setFloats((previous) => [...previous.slice(-7), ...created]);
      for (const item of created) {
        const timeoutId = window.setTimeout(() => {
          timeoutIdsRef.current.delete(timeoutId);
          setFloats((previous) => previous.filter((float) => float.id !== item.id));
        }, 620);
        timeoutIdsRef.current.add(timeoutId);
      }
    },
    [sound],
  );

  const applyResult = useCallback(
    (result: { state: RitmoState; events: RitmoEvent[] }) => {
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
        callbacksRef.current.onRunFinished(resultOfRitmo(result.state));
      }
    },
    [handleEvents],
  );

  useEffect(() => {
    if (state.status !== "playing") return;
    let frame = 0;
    const loop = () => {
      const now = performance.now();
      const result = tickRitmo(stateRef.current, now, rngRef.current);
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
      for (const timeoutId of timeoutIdsRef.current) window.clearTimeout(timeoutId);
      timeoutIdsRef.current.clear();
      setFloats([]);
      setFlash(null);
      setShareStatus("idle");
      finishReportedRef.current = false;
      bestAtStartRef.current = bestScore;
      if (soundEnabledRef.current) sound.start();
      const now = performance.now();
      rngRef.current = Math.random;
      const next = startRitmo(now, rngRef.current);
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

  const pressLane = useCallback(
    (lane: RitmoLane) => {
      const current = stateRef.current;
      if (current.status !== "playing") return;
      const now = performance.now();
      applyResult(pressRitmo(current, lane, now, rngRef.current));
    },
    [applyResult],
  );

  const finishRun = useCallback(() => {
    if (stateRef.current.status !== "playing") return;
    const now = performance.now();
    applyResult(finishRitmo(stateRef.current, now));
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
      const lane = laneFromKey(event.key);
      if (lane === null || stateRef.current.status !== "playing") return;
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)
      ) {
        return;
      }
      event.preventDefault();
      pressLane(lane);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [pressLane]);

  const elapsedMs =
    state.status === "playing"
      ? state.lastTickAt - state.startedAt
      : state.status === "finished"
        ? state.finishedAt - state.startedAt
        : 0;
  const elapsedSeconds = Math.max(0, Math.floor(elapsedMs / 1_000));
  const elapsedLabel = `${Math.floor(elapsedSeconds / 60)}:${String(elapsedSeconds % 60).padStart(2, "0")}`;
  const remainingMs =
    state.status === "playing"
      ? Math.max(0, state.endsAt - state.lastTickAt)
      : state.status === "idle"
        ? RITMO_SONG_MS
        : 0;
  const shownBest = Math.max(bestScore, state.score);
  const isNewRecord =
    state.status === "finished" && state.score > 0 && state.score > bestAtStartRef.current;
  const missing = Math.max(0, goal - state.score);
  const lives = Math.max(0, RITMO_MAX_MISTAKES - state.mistakes);
  const elapsedPlaying = state.status === "playing" ? state.lastTickAt - state.startedAt : 0;
  const visibleNotes =
    state.status === "playing"
      ? state.notes
          .filter((note) => {
            if (note.status !== "pending") return false;
            const timeToHit = note.hitAt - elapsedPlaying;
            return timeToHit <= RITMO_APPROACH_MS && timeToHit >= -200;
          })
          .map((note) => ({
            ...note,
            y:
              ((elapsedPlaying - (note.hitAt - RITMO_APPROACH_MS)) / RITMO_APPROACH_MS) *
              HIT_LINE_PCT,
          }))
      : [];

  return (
    <section
      className="surface-card mx-auto w-full max-w-2xl p-4 sm:p-6"
      aria-labelledby="ritmo-title"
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
            id="ritmo-title"
            className="mt-1 flex items-center gap-2 text-2xl font-black sm:text-3xl"
          >
            <Activity className="h-6 w-6 text-primary" />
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
              data-testid="ritmo-finish-button"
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
            data-testid="ritmo-sound"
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

                <p className="text-2xl font-black tabular-nums" data-testid="ritmo-score">
                  {state.score}
                </p>
              </div>

              <div className="min-w-0 text-center">
                {state.combo >= 2 ? (
                  <span
                    className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-1 text-sm font-bold text-amber-600 dark:text-amber-400"
                    data-testid="ritmo-combo"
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

                  <span data-testid="ritmo-time">{messages.time(elapsedLabel)}</span>
                </p>

                <p className="mt-0.5 text-xs text-muted-foreground" data-testid="ritmo-best">
                  {shownBest > 0 ? messages.best(shownBest) : messages.noBest}
                </p>
              </div>
            </div>

            <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="ritmo-progress-fill h-full rounded-full bg-primary"
                style={{ "--ritmo-remain": String(remainingMs / RITMO_SONG_MS) }}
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
                data-testid="ritmo-lives"
                data-lives={lives}
                aria-label={messages.livesLabel(lives)}
              >
                {Array.from({ length: RITMO_MAX_MISTAKES }, (_, index) => (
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
              role="application"
              tabIndex={0}
              aria-label={messages.arenaLabel}
              data-testid="ritmo-board"
              data-status={state.status}
              onPointerDown={(event) => {
                if (stateRef.current.status !== "playing") return;
                const rect = event.currentTarget.getBoundingClientRect();
                if (rect.width <= 0) return;
                const lane = Math.min(
                  3,
                  Math.max(0, Math.floor(((event.clientX - rect.left) / rect.width) * 4)),
                ) as RitmoLane;
                pressLane(lane);
              }}
              className={cn(
                "relative h-[420px] w-full touch-none select-none overflow-hidden rounded-2xl border-2 border-border bg-card outline-none focus-visible:ring-2 focus-visible:ring-primary sm:h-[480px]",
                state.status === "playing" && "cursor-pointer",
              )}
            >
              <div className="absolute inset-0 grid grid-cols-4" aria-hidden="true">
                {LANES.map((lane) => (
                  <div
                    key={lane}
                    className={cn(
                      "border-r border-border/40 bg-muted/10 transition-colors duration-100 last:border-r-0",
                      flash?.lane === lane &&
                        (flash.good ? "bg-emerald-500/15" : "bg-destructive/15"),
                    )}
                  />
                ))}
              </div>

              <span className="ritmo-hitline" aria-hidden="true" />

              {visibleNotes.map((note) => (
                <span
                  key={note.id}
                  data-testid="ritmo-note"
                  data-lane={note.lane}
                  data-note-id={note.id}
                  className={cn("ritmo-note", LANE_TONES[note.lane])}
                  style={{
                    "--ritmo-x": `${note.lane * 25}%`,
                    "--ritmo-y": `${note.y}%`,
                  }}
                />
              ))}

              {floats.map((float) => (
                <span
                  key={float.id}
                  className={cn(
                    "na-mosca-float absolute text-sm font-black drop-shadow-sm",
                    float.kind === "perfect"
                      ? "text-amber-500"
                      : float.kind === "good"
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-destructive",
                  )}
                  style={{
                    "--na-mosca-x": `${float.lane * 25 + 12.5}%`,
                    "--na-mosca-y": "66%",
                  }}
                >
                  {float.kind === "perfect"
                    ? `${messages.perfectFloat} ${messages.scoreFloat(float.points)}`
                    : float.kind === "good"
                      ? `${messages.goodFloat} ${messages.scoreFloat(float.points)}`
                      : float.kind === "miss"
                        ? messages.missFloat
                        : messages.wrongFloat}
                </span>
              ))}

              <div className="absolute inset-x-0 bottom-2 grid grid-cols-4 px-2" aria-hidden="true">
                {messages.keyLabels.map((label) => (
                  <span
                    key={label}
                    className="mx-auto grid h-7 w-9 place-items-center rounded-lg border border-border/60 bg-background/80 text-xs font-bold text-muted-foreground"
                  >
                    {label}
                  </span>
                ))}
              </div>

              {state.status === "idle" ? (
                <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2.5 bg-background/85 p-5 text-center backdrop-blur-sm">
                  <span className="grid h-14 w-14 place-items-center rounded-full bg-primary/15 text-primary">
                    <Activity className="h-7 w-7" />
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
                    data-testid="ritmo-start"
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
                  data-testid="ritmo-finish"
                >
                  <p className="text-[11px] font-bold uppercase tracking-widest text-primary">
                    {messages.finishTitle}
                  </p>

                  <p
                    className="text-4xl font-black leading-none tabular-nums"
                    data-testid="ritmo-final-score"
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
                      <dt className="text-muted-foreground">{messages.hitsLabel}</dt>

                      <dd className="font-semibold">{state.hits}</dd>
                    </div>

                    <div>
                      <dt className="text-muted-foreground">{messages.perfectsLabel}</dt>

                      <dd className="font-semibold">{state.perfects}</dd>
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
                    data-testid="ritmo-reward"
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
                          data-testid="ritmo-reward-retry"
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
                        data-testid="ritmo-record-bonus"
                        className="font-semibold text-amber-600 dark:text-amber-400"
                      >
                        {messages.recordBonus(recordBonusLabel)}
                      </p>
                    ) : null}

                    {reward !== "login" ? (
                      <div
                        className="border-t border-border/50 pt-0.5"
                        data-testid="ritmo-loss"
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
                      data-testid="ritmo-again"
                    >
                      <RotateCcw className="h-4 w-4" />
                      {messages.playAgain}
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      className="gap-2"
                      onClick={() => void shareRun()}
                      data-testid="ritmo-share"
                    >
                      <Share2 className="h-4 w-4" />
                      {messages.shareButton}
                    </Button>
                  </div>

                  {shareStatus !== "idle" ? (
                    <p
                      aria-live="polite"
                      className="text-[10px] text-muted-foreground"
                      data-testid="ritmo-share-status"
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
