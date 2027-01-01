import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  ChevronLeft,
  Donut,
  Fish,
  Ghost,
  Heart,
  LayoutGrid,
  Leaf,
  type LucideIcon,
  Music,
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
  Zap,
} from "lucide-react";

import { createParesSound } from "../../../lib/games/pares-sound.js";
import {
  PARES_MAX_MISTAKES,
  PARES_PAIRS,
  finishPares,
  flipPares,
  idlePares,
  resultOfPares,
  startPares,
  tickPares,
} from "../../../lib/games/pares.js";
import { cn } from "../../../lib/utils.js";
import { useMessages } from "../../../messages/messages-context.js";
import type { ParesEvent } from "../../../types/domain/games/pares-event.js";
import type { ParesProps } from "../../../types/domain/games/pares-props.js";
import type { ParesRng } from "../../../types/domain/games/pares-rng.js";
import type { ParesState } from "../../../types/domain/games/pares-state.js";
import { AppLink } from "../../../ui/app-link.js";
import { Button } from "../../../ui/button.js";

const CARD_ICONS: readonly LucideIcon[] = [Star, Rocket, Music, Fish, Leaf, Zap, Donut, Ghost];

const CARD_TONES: readonly string[] = [
  "text-amber-500",
  "text-sky-500",
  "text-violet-500",
  "text-cyan-500",
  "text-emerald-500",
  "text-yellow-500",
  "text-rose-500",
  "text-fuchsia-500",
];

/** Pares: 4×4 de cartas com 8 pares; erro custa vida e faíscas, pares em sequência dão combo. */
export function Pares({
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
}: ParesProps) {
  const messages = useMessages().pares;
  const [state, setState] = useState<ParesState>(() => idlePares());
  const stateRef = useRef(state);
  const rngRef = useRef<ParesRng>(Math.random);
  const sound = useMemo(() => createParesSound(), []);
  const soundEnabledRef = useRef(soundEnabled);
  const callbacksRef = useRef({ onRunStarted, onRunFinished });
  const finishReportedRef = useRef(false);
  const bestAtStartRef = useRef(bestScore);
  const [floats, setFloats] = useState<
    Array<{ id: number; x: number; y: number; kind: "match" | "mismatch"; points: number }>
  >([]);
  const floatIdRef = useRef(1);
  const timeoutIdsRef = useRef<Set<number>>(new Set());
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
    };
  }, []);

  const handleEvents = useCallback(
    (events: ParesEvent[]) => {
      if (events.length === 0) return;
      const created: Array<{
        id: number;
        x: number;
        y: number;
        kind: "match" | "mismatch";
        points: number;
      }> = [];
      for (const event of events) {
        if (event.type === "flip") {
          if (soundEnabledRef.current) sound.flip();
        } else if (event.type === "match") {
          if (soundEnabledRef.current) sound.match(event.combo);
          const last = event.indexes[event.indexes.length - 1] ?? 0;
          const col = last % 4;
          const row = Math.floor(last / 4);
          created.push({
            id: floatIdRef.current++,
            x: col * 25 + 12.5,
            y: row * 25 + 12.5,
            kind: "match",
            points: event.points,
          });
        } else if (event.type === "mismatch") {
          if (soundEnabledRef.current) sound.mismatch();
          const last = event.indexes[event.indexes.length - 1] ?? 0;
          created.push({
            id: floatIdRef.current++,
            x: (last % 4) * 25 + 12.5,
            y: Math.floor(last / 4) * 25 + 25,
            kind: "mismatch",
            points: 0,
          });
        } else if (event.type === "finish") {
          if (soundEnabledRef.current) sound.finish();
        }
      }
      if (created.length === 0) return;
      setFloats((previous) => [...previous.slice(-6), ...created]);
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
    (result: { state: ParesState; events: ParesEvent[] }) => {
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
        callbacksRef.current.onRunFinished(resultOfPares(result.state));
      }
    },
    [handleEvents],
  );

  useEffect(() => {
    if (state.status !== "playing") return;
    let frame = 0;
    const loop = () => {
      const now = performance.now();
      const result = tickPares(stateRef.current, now, rngRef.current);
      if (result.state !== stateRef.current) {
        stateRef.current = result.state;
        setState(result.state);
      }
      if (stateRef.current.status === "playing") {
        frame = window.requestAnimationFrame(loop);
      }
    };
    frame = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(frame);
  }, [state.status]);

  const startRun = useCallback(() => {
    if (startingRef.current) return;
    const launch = () => {
      for (const timeoutId of timeoutIdsRef.current) window.clearTimeout(timeoutId);
      timeoutIdsRef.current.clear();
      setFloats([]);
      setShareStatus("idle");
      finishReportedRef.current = false;
      bestAtStartRef.current = bestScore;
      if (soundEnabledRef.current) sound.start();
      const now = performance.now();
      rngRef.current = Math.random;
      const next = startPares(now, rngRef.current);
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

  const flipCard = useCallback(
    (index: number) => {
      if (stateRef.current.status !== "playing") return;
      const now = performance.now();
      applyResult(flipPares(stateRef.current, index, now, rngRef.current));
    },
    [applyResult],
  );

  const finishRun = useCallback(() => {
    if (stateRef.current.status !== "playing") return;
    const now = performance.now();
    applyResult(finishPares(stateRef.current, now));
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
  const lives = Math.max(0, PARES_MAX_MISTAKES - state.mistakes);
  const previewing = state.previewUntil > 0;
  const previewSeconds = Math.max(1, Math.ceil((state.previewUntil - state.lastTickAt) / 1_000));
  const mismatchShowing = state.flipped.length === 2 && state.hidingAt > 0;

  return (
    <section
      className="surface-card mx-auto w-full max-w-2xl p-4 sm:p-6"
      aria-labelledby="pares-title"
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
            id="pares-title"
            className="mt-1 flex items-center gap-2 text-2xl font-black sm:text-3xl"
          >
            <LayoutGrid className="h-6 w-6 text-primary" />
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
              data-testid="pares-finish-button"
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
            data-testid="pares-sound"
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

                <p className="text-2xl font-black tabular-nums" data-testid="pares-score">
                  {state.score}
                </p>
              </div>

              <div className="min-w-0 text-center">
                {state.combo >= 2 ? (
                  <span
                    className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-1 text-sm font-bold text-amber-600 dark:text-amber-400"
                    data-testid="pares-combo"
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

                  <span data-testid="pares-time">{messages.time(elapsedLabel)}</span>
                </p>

                <p className="mt-0.5 text-xs text-muted-foreground" data-testid="pares-best">
                  {shownBest > 0 ? messages.best(shownBest) : messages.noBest}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
              <span className="flex flex-wrap items-center gap-x-2">
                <span>{messages.pairsProgress(state.pairsFound, PARES_PAIRS)}</span>
                {state.score >= goal ? (
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                    {messages.goalReached}
                  </span>
                ) : null}
              </span>

              <span
                className="flex items-center gap-0.5"
                data-testid="pares-lives"
                data-lives={lives}
                aria-label={messages.livesLabel(lives)}
              >
                {Array.from({ length: PARES_MAX_MISTAKES }, (_, index) => (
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

          <div className="mt-3 flex min-h-8 items-center justify-center">
            {previewing ? (
              <p
                role="status"
                data-testid="pares-preview"
                className="rounded-full border border-primary/40 bg-primary/10 px-4 py-1.5 text-center text-xs font-bold text-primary"
              >
                {messages.preview(previewSeconds)}
              </p>
            ) : null}
          </div>

          <div className="relative mx-auto w-full max-w-[480px]">
            <div
              className="relative grid aspect-square w-full grid-cols-4 grid-rows-4 gap-2 sm:gap-3"
              data-testid="pares-board"
              data-status={state.status}
              data-preview={previewing ? "true" : "false"}
              data-mistakes={state.mistakes}
              role="group"
              aria-label={messages.arenaLabel}
            >
              {state.cards.map((card, index) => {
                const faceUp = card.matched || previewing || state.flipped.includes(index);
                const symbol = messages.symbols[card.symbol] ?? "";
                const SymbolIcon = CARD_ICONS[card.symbol] ?? Star;
                const tone = CARD_TONES[card.symbol] ?? "text-primary";
                const label = card.matched
                  ? messages.cardMatchedLabel(index + 1, symbol)
                  : faceUp
                    ? messages.cardRevealedLabel(index + 1, symbol)
                    : messages.cardHiddenLabel(index + 1);
                return (
                  <button
                    key={card.id}
                    type="button"
                    data-testid="pares-card"
                    data-index={index}
                    data-state={card.matched ? "matched" : faceUp ? "flipped" : "hidden"}
                    data-symbol={symbol}
                    aria-label={label}
                    disabled={state.status !== "playing" || previewing}
                    onClick={() => flipCard(index)}
                    className={cn(
                      "pares-card relative grid aspect-square place-items-center rounded-xl border-b-4 text-2xl outline-none transition-all duration-150 focus-visible:ring-2 focus-visible:ring-ring sm:text-3xl",
                      !faceUp &&
                        "border-primary/80 bg-gradient-to-br from-primary to-primary/70 text-primary-foreground hover:brightness-110",
                      faceUp && "border-border bg-card text-foreground",
                      card.matched &&
                        "border-emerald-600/60 bg-emerald-500/15 ring-2 ring-emerald-500/50",
                      mismatchShowing &&
                        state.flipped.includes(index) &&
                        "border-destructive/70 ring-2 ring-destructive/60",
                    )}
                  >
                    {faceUp ? (
                      <SymbolIcon
                        aria-hidden="true"
                        strokeWidth={2.4}
                        className={cn("h-7 w-7 select-none sm:h-9 sm:w-9", tone)}
                      />
                    ) : (
                      <Sparkles aria-hidden="true" className="h-5 w-5 opacity-70" />
                    )}
                  </button>
                );
              })}

              {floats.map((float) => (
                <span
                  key={float.id}
                  className={cn(
                    "pares-float absolute z-20 text-sm font-black drop-shadow-sm",
                    float.kind === "match"
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-destructive",
                  )}
                  style={{
                    "--pares-x": `${float.x}%`,
                    "--pares-y": `${float.y}%`,
                  }}
                >
                  {float.kind === "match"
                    ? messages.scoreFloat(float.points)
                    : messages.mismatchFloat}
                </span>
              ))}

              {state.status === "idle" ? (
                <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2.5 rounded-xl bg-background/88 p-5 text-center backdrop-blur-sm">
                  <span className="grid h-14 w-14 place-items-center rounded-full bg-primary/15 text-primary">
                    <LayoutGrid className="h-7 w-7" />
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
                    data-testid="pares-start"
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
                  className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-1.5 overflow-y-auto rounded-xl bg-background/92 p-3 text-center backdrop-blur-sm sm:p-5"
                  data-testid="pares-finish"
                >
                  <p className="text-[11px] font-bold uppercase tracking-widest text-primary">
                    {messages.finishTitle}
                  </p>

                  <p
                    className="text-4xl font-black leading-none tabular-nums"
                    data-testid="pares-final-score"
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
                      <dt className="text-muted-foreground">{messages.pairsLabel}</dt>

                      <dd className="font-semibold">
                        {messages.pairsProgress(state.pairsFound, PARES_PAIRS)}
                      </dd>
                    </div>

                    <div>
                      <dt className="text-muted-foreground">{messages.movesLabel}</dt>

                      <dd className="font-semibold">{state.moves}</dd>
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
                    data-testid="pares-reward"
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
                          data-testid="pares-reward-retry"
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
                        data-testid="pares-record-bonus"
                        className="font-semibold text-amber-600 dark:text-amber-400"
                      >
                        {messages.recordBonus(recordBonusLabel)}
                      </p>
                    ) : null}

                    {reward !== "login" ? (
                      <div
                        className="border-t border-border/50 pt-0.5"
                        data-testid="pares-loss"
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
                      data-testid="pares-again"
                    >
                      <RotateCcw className="h-4 w-4" />
                      {messages.playAgain}
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      className="gap-2"
                      onClick={() => void shareRun()}
                      data-testid="pares-share"
                    >
                      <Share2 className="h-4 w-4" />
                      {messages.shareButton}
                    </Button>
                  </div>

                  {shareStatus !== "idle" ? (
                    <p
                      aria-live="polite"
                      className="text-[10px] text-muted-foreground"
                      data-testid="pares-share-status"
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
