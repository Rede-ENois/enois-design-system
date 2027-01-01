import {
  type KeyboardEvent,
  type PointerEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  ChevronLeft,
  Flame,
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

import { createNaMoscaSound } from "../../../lib/games/na-mosca-sound.js";
import {
  accuracyOfNaMosca,
  finishNaMosca,
  idleNaMosca,
  resultOfNaMosca,
  startNaMosca,
  swatNaMosca,
  tickNaMosca,
} from "../../../lib/games/na-mosca.js";
import { cn } from "../../../lib/utils.js";
import { useMessages } from "../../../messages/messages-context.js";
import type { NaMoscaEffect } from "../../../types/domain/games/na-mosca-effect.js";
import type { NaMoscaEvent } from "../../../types/domain/games/na-mosca-event.js";
import type { NaMoscaProps } from "../../../types/domain/games/na-mosca-props.js";
import type { NaMoscaState } from "../../../types/domain/games/na-mosca-state.js";
import { AppLink } from "../../../ui/app-link.js";
import { Button } from "../../../ui/button.js";

import { NaMoscaFlySprite } from "./na-mosca-fly.js";

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function splatTone(type: NaMoscaEffect["type"]): string {
  if (type === "gold") return "bg-amber-400/45";
  if (type === "sting") return "bg-destructive/30";
  if (type === "hit") return "bg-foreground/20";
  return "";
}

function floatTone(type: NaMoscaEffect["type"]): string {
  if (type === "gold") return "text-amber-500";
  if (type === "sting") return "text-destructive";
  if (type === "hit") return "text-foreground";
  return "text-muted-foreground";
}

/**
 * Na Mosca: a brincadeira de dar patadas nas moscas.
 *
 * Mexe o ponteiro/toque (ou setas + espaço) para acertar moscas que passeiam pela arena.
 * Mosca de ouro vale o triplo, vespa tira 100 e zera o combo, e mosca que escapa também
 * zera o combo. O motor é puro (lib/games/na-mosca.ts); a view cuida de rAF, som e partículas.
 */
export function NaMosca({
  loading,
  loadError,
  onRetryLoad,
  goal,
  rewardLabel,
  bestScore,
  soundEnabled,
  reward,
  recordBonusLabel,
  loginHref,
  backHref,
  onToggleSound,
  onRunStarted,
  onRunFinished,
  onRetryReward,
}: NaMoscaProps) {
  const messages = useMessages().naMosca;
  const [state, setState] = useState<NaMoscaState>(() => idleNaMosca());
  const stateRef = useRef(state);
  const rngRef = useRef<() => number>(Math.random);
  const sound = useMemo(() => createNaMoscaSound(), []);
  const soundEnabledRef = useRef(soundEnabled);
  const callbacksRef = useRef({ onRunStarted, onRunFinished });
  const finishReportedRef = useRef(false);
  const bestAtStartRef = useRef(bestScore);
  const [effects, setEffects] = useState<NaMoscaEffect[]>([]);
  const effectIdRef = useRef(1);
  const timeoutIdsRef = useRef<Set<number>>(new Set());
  const [shaking, setShaking] = useState(false);
  const shakeTimerRef = useRef<number | null>(null);
  const arenaRef = useRef<HTMLDivElement>(null);
  const [aim, setAim] = useState({ x: 0.5, y: 0.5 });
  const aimRef = useRef(aim);
  const [keyboardAim, setKeyboardAim] = useState(false);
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
    const timeoutIds = timeoutIdsRef.current;
    const shakeTimer = shakeTimerRef;
    return () => {
      for (const timeoutId of timeoutIds) window.clearTimeout(timeoutId);
      timeoutIds.clear();
      if (shakeTimer.current !== null) window.clearTimeout(shakeTimer.current);
    };
  }, []);

  const moveAim = useCallback((next: { x: number; y: number }) => {
    aimRef.current = next;
    setAim(next);
  }, []);

  const handleEvents = useCallback(
    (events: NaMoscaEvent[], now: number) => {
      if (events.length === 0) return;
      const created: NaMoscaEffect[] = [];
      for (const event of events) {
        if (event.type === "hit") {
          if (soundEnabledRef.current) sound.hit(event.kind, event.combo);
          created.push({
            id: effectIdRef.current++,
            type: event.kind === "gold" ? "gold" : "hit",
            x: event.x,
            y: event.y,
            points: event.points,
            createdAt: now,
          });
        } else if (event.type === "miss") {
          if (soundEnabledRef.current) sound.miss();
          created.push({
            id: effectIdRef.current++,
            type: "miss",
            x: event.x,
            y: event.y,
            points: 0,
            createdAt: now,
          });
        } else if (event.type === "sting") {
          if (soundEnabledRef.current) sound.sting();
          created.push({
            id: effectIdRef.current++,
            type: "sting",
            x: event.x,
            y: event.y,
            points: event.points,
            createdAt: now,
          });
          setShaking(true);
          if (shakeTimerRef.current !== null) window.clearTimeout(shakeTimerRef.current);
          shakeTimerRef.current = window.setTimeout(() => {
            shakeTimerRef.current = null;
            setShaking(false);
          }, 340);
        } else if (event.type === "escape") {
          if (soundEnabledRef.current) sound.escape();
          created.push({
            id: effectIdRef.current++,
            type: "escape",
            x: event.x,
            y: event.y,
            points: 0,
            createdAt: now,
          });
        } else if (event.type === "finish") {
          if (soundEnabledRef.current) sound.finish();
        }
      }
      if (created.length === 0) return;
      setEffects((previous) => [...previous.slice(-8), ...created]);
      for (const effect of created) {
        const timeoutId = window.setTimeout(() => {
          timeoutIdsRef.current.delete(timeoutId);
          setEffects((previous) => previous.filter((item) => item.id !== effect.id));
        }, 720);
        timeoutIdsRef.current.add(timeoutId);
      }
    },
    [sound],
  );

  const applyResult = useCallback(
    (result: { state: NaMoscaState; events: NaMoscaEvent[] }, now: number) => {
      const previous = stateRef.current;
      stateRef.current = result.state;
      setState(result.state);
      handleEvents(result.events, now);
      if (
        result.state.status === "finished" &&
        previous.status !== "finished" &&
        !finishReportedRef.current
      ) {
        finishReportedRef.current = true;
        callbacksRef.current.onRunFinished(resultOfNaMosca(result.state));
      }
    },
    [handleEvents],
  );

  useEffect(() => {
    if (state.status !== "playing") return;
    let frame = 0;
    const loop = () => {
      const now = performance.now();
      const result = tickNaMosca(stateRef.current, now, rngRef.current);
      if (result.state !== stateRef.current) {
        applyResult(result, now);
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
      if (soundEnabledRef.current) sound.start();
      finishReportedRef.current = false;
      bestAtStartRef.current = bestScore;
      rngRef.current = Math.random;
      const now = performance.now();
      setEffects([]);
      setShaking(false);
      setKeyboardAim(false);
      setShareStatus("idle");
      moveAim({ x: 0.5, y: 0.5 });
      const next = startNaMosca(now, rngRef.current);
      stateRef.current = next;
      setState(next);
      arenaRef.current?.focus({ preventScroll: true });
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
  }, [bestScore, moveAim, sound]);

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

  const finishRun = useCallback(() => {
    if (stateRef.current.status !== "playing") return;
    const now = performance.now();
    applyResult(finishNaMosca(stateRef.current, now), now);
  }, [applyResult]);

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (stateRef.current.status !== "playing") return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const x = clamp01((event.clientX - rect.left) / rect.width);
    const y = clamp01((event.clientY - rect.top) / rect.height);
    setKeyboardAim(false);
    moveAim({ x, y });
    const now = performance.now();
    applyResult(swatNaMosca(stateRef.current, x, y, now, rngRef.current), now);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (stateRef.current.status !== "playing") return;
    const step = event.shiftKey ? 0.14 : 0.07;
    const current = aimRef.current;
    if (event.key === " " || event.key === "Enter") {
      event.preventDefault();
      setKeyboardAim(true);
      const now = performance.now();
      applyResult(swatNaMosca(stateRef.current, current.x, current.y, now, rngRef.current), now);
      return;
    }
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      setKeyboardAim(true);
      moveAim({ x: Math.max(0.02, current.x - step), y: current.y });
      return;
    }
    if (event.key === "ArrowRight") {
      event.preventDefault();
      setKeyboardAim(true);
      moveAim({ x: Math.min(0.98, current.x + step), y: current.y });
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      setKeyboardAim(true);
      moveAim({ x: current.x, y: Math.max(0.02, current.y - step) });
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setKeyboardAim(true);
      moveAim({ x: current.x, y: Math.min(0.98, current.y + step) });
    }
  };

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
  const accuracy = accuracyOfNaMosca(state);
  const missing = Math.max(0, goal - state.score);

  return (
    <section
      className="surface-card mx-auto w-full max-w-2xl p-4 sm:p-6"
      aria-labelledby="na-mosca-title"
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
            id="na-mosca-title"
            className="mt-1 flex items-center gap-2 text-2xl font-black sm:text-3xl"
          >
            <Target className="h-6 w-6 text-primary" />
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
              data-testid="na-mosca-finish-button"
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
            data-testid="na-mosca-sound"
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

                <p className="text-2xl font-black tabular-nums" data-testid="na-mosca-score">
                  {state.score}
                </p>
              </div>

              <div className="min-w-0 text-center">
                {state.combo >= 2 ? (
                  <span
                    className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-1 text-sm font-bold text-amber-600 dark:text-amber-400"
                    data-testid="na-mosca-combo"
                  >
                    <Flame className="h-3.5 w-3.5" />
                    {messages.combo(state.combo)}
                  </span>
                ) : (
                  <span className="text-xs text-muted-foreground">{messages.goal(goal)}</span>
                )}
              </div>

              <div className="text-right">
                <p className="flex items-center justify-end gap-1 text-xs font-semibold text-foreground">
                  <Timer className="h-3.5 w-3.5 text-primary" />

                  <span data-testid="na-mosca-time">{messages.time(elapsedLabel)}</span>
                </p>

                <p className="mt-0.5 text-xs text-muted-foreground" data-testid="na-mosca-best">
                  {shownBest > 0 ? messages.best(shownBest) : messages.noBest}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
              <span>{messages.goalProgress(state.score, goal)}</span>
              {state.score >= goal ? (
                <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                  {messages.goalReached}
                </span>
              ) : null}
            </div>
          </div>

          <div className="relative mx-auto mt-4 w-full max-w-[540px]">
            <div
              ref={arenaRef}
              role="application"
              tabIndex={0}
              aria-label={messages.arenaLabel}
              data-testid="na-mosca-arena"
              data-status={state.status}
              onPointerDown={onPointerDown}
              onKeyDown={onKeyDown}
              className={cn(
                "na-mosca-arena relative aspect-square w-full touch-none select-none overflow-hidden rounded-2xl border-2 border-border bg-card outline-none focus-visible:ring-2 focus-visible:ring-primary",
                state.status === "playing" && "cursor-crosshair",
                shaking && "na-mosca-shake",
              )}
            >
              {state.fly ? (
                <div
                  key={state.fly.id}
                  data-testid="na-mosca-fly"
                  data-kind={state.fly.kind}
                  className="pointer-events-none absolute left-[var(--na-mosca-x)] top-[var(--na-mosca-y)] h-[var(--na-mosca-size)] w-[var(--na-mosca-size)] -translate-x-1/2 -translate-y-1/2 will-change-transform"
                  style={{
                    "--na-mosca-x": `${state.fly.x * 100}%`,
                    "--na-mosca-y": `${state.fly.y * 100}%`,
                    "--na-mosca-size": `${state.fly.radius * 200}%`,
                  }}
                >
                  <NaMoscaFlySprite kind={state.fly.kind} />
                </div>
              ) : null}

              {effects.map((effect) => (
                <div
                  key={effect.id}
                  className="pointer-events-none absolute inset-0"
                  style={{
                    "--na-mosca-x": `${effect.x * 100}%`,
                    "--na-mosca-y": `${effect.y * 100}%`,
                  }}
                >
                  {effect.type !== "miss" && effect.type !== "escape" ? (
                    <span
                      className={cn(
                        "na-mosca-splat absolute h-12 w-12 rounded-full",
                        splatTone(effect.type),
                      )}
                    />
                  ) : null}
                  <span
                    className={cn(
                      "na-mosca-float absolute whitespace-nowrap text-sm font-black tabular-nums drop-shadow-sm",
                      floatTone(effect.type),
                    )}
                  >
                    {effect.type === "hit" || effect.type === "gold"
                      ? messages.scoreFloat(effect.points)
                      : effect.type === "sting"
                        ? messages.stingFloat(effect.points)
                        : effect.type === "miss"
                          ? messages.missFloat
                          : messages.escapeFloat}
                  </span>
                </div>
              ))}

              {state.status === "playing" && keyboardAim ? (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-[var(--na-mosca-x)] top-[var(--na-mosca-y)] z-[5] h-9 w-9 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-primary shadow-[0_0_0_3px_var(--background)]"
                  style={{
                    "--na-mosca-x": `${aim.x * 100}%`,
                    "--na-mosca-y": `${aim.y * 100}%`,
                  }}
                >
                  <span className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary" />
                </span>
              ) : null}

              {state.status === "idle" ? (
                <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2.5 bg-background/85 p-5 text-center backdrop-blur-sm">
                  <span className="grid h-14 w-14 place-items-center rounded-full bg-primary/15 text-primary">
                    <Target className="h-7 w-7" />
                  </span>

                  <h2 className="text-xl font-bold">{messages.startTitle}</h2>

                  <p className="max-w-sm text-sm text-muted-foreground">
                    {messages.startDescription}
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
                    data-testid="na-mosca-start"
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
                  className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-1.5 overflow-y-auto bg-background/90 p-3 text-center backdrop-blur-sm sm:p-5"
                  data-testid="na-mosca-finish"
                >
                  <p className="text-[11px] font-bold uppercase tracking-widest text-primary">
                    {messages.finishTitle}
                  </p>

                  <p
                    className="text-4xl font-black leading-none tabular-nums"
                    data-testid="na-mosca-final-score"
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

                  <dl className="mt-1 grid grid-cols-3 gap-x-3 gap-y-1 text-[11px]">
                    <div>
                      <dt className="text-muted-foreground">{messages.accuracy}</dt>

                      <dd className="font-semibold">{messages.accuracyValue(accuracy)}</dd>
                    </div>

                    <div>
                      <dt className="text-muted-foreground">{messages.maxCombo}</dt>

                      <dd className="font-semibold">{state.bestCombo}</dd>
                    </div>

                    <div>
                      <dt className="text-muted-foreground">{messages.hits}</dt>

                      <dd className="font-semibold">{state.hits}</dd>
                    </div>

                    <div>
                      <dt className="text-muted-foreground">{messages.escaped}</dt>

                      <dd className="font-semibold">{state.escaped}</dd>
                    </div>

                    <div>
                      <dt className="text-muted-foreground">{messages.stings}</dt>

                      <dd className="font-semibold">{state.stings}</dd>
                    </div>

                    <div>
                      <dt className="text-muted-foreground">{messages.bestLabel}</dt>

                      <dd className="font-semibold tabular-nums">{shownBest}</dd>
                    </div>
                  </dl>

                  <div
                    className="mt-1 w-full max-w-xs rounded-lg border border-border/60 bg-muted/40 px-3 py-1.5 text-[11px] leading-snug"
                    data-testid="na-mosca-reward"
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
                          data-testid="na-mosca-reward-retry"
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
                        data-testid="na-mosca-record-bonus"
                        className="font-semibold text-amber-600 dark:text-amber-400"
                      >
                        {messages.recordBonus(recordBonusLabel)}
                      </p>
                    ) : null}
                  </div>

                  <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
                    <Button
                      type="button"
                      className="gap-2"
                      onClick={startRun}
                      data-testid="na-mosca-again"
                    >
                      <RotateCcw className="h-4 w-4" />
                      {messages.playAgain}
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      className="gap-2"
                      onClick={() => void shareRun()}
                      data-testid="na-mosca-share"
                    >
                      <Share2 className="h-4 w-4" />
                      {messages.shareButton}
                    </Button>
                  </div>

                  {shareStatus !== "idle" ? (
                    <p
                      aria-live="polite"
                      className="text-[10px] text-muted-foreground"
                      data-testid="na-mosca-share-status"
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
