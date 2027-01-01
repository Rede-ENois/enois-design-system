import { describe, expect, it } from "vitest";

import type { RitmoLane } from "../../types/domain/games/ritmo-lane.js";

import {
  RITMO_FIRST_NOTE_MS,
  RITMO_HIT_WINDOW_MS,
  RITMO_MAX_MISTAKES,
  RITMO_MAX_SCORE,
  RITMO_SONG_MS,
  accuracyOfRitmo,
  createRitmoRng,
  finishRitmo,
  generateRitmoChart,
  idleRitmo,
  pressRitmo,
  resultOfRitmo,
  startRitmo,
  tickRitmo,
} from "./ritmo.js";

const NOW = 1_000_000;
const otherLane = (lane: RitmoLane): RitmoLane => ((lane + 1) % 4) as RitmoLane;

describe("motor do Ritmo", () => {
  it("gera uma música determinística, ordenada e dentro dos 18 s", () => {
    const a = generateRitmoChart(createRitmoRng(7));
    const b = generateRitmoChart(createRitmoRng(7));
    const c = generateRitmoChart(createRitmoRng(8));
    expect(a.length).toBeGreaterThan(15);
    expect(a).toEqual(b);
    expect(a).not.toEqual(c);
    expect(a[0]!.hitAt).toBe(RITMO_FIRST_NOTE_MS);
    expect(a[0]!.status).toBe("pending");
    for (let i = 1; i < a.length; i += 1) {
      expect(a[i]!.hitAt).toBeGreaterThan(a[i - 1]!.hitAt);
      expect(a[i]!.lane).not.toBe(a[i - 1]!.lane);
      expect(a[i]!.lane).toBeGreaterThanOrEqual(0);
      expect(a[i]!.lane).toBeLessThanOrEqual(3);
    }
    expect(a.at(-1)!.hitAt).toBeLessThanOrEqual(RITMO_SONG_MS - 1_100);
  });

  it("acertar no tempo soma pontos, combo e distingue perfeito de bom", () => {
    const rng = createRitmoRng(11);
    let state = startRitmo(NOW, rng);
    const first = state.notes[0]!;
    const perfect = pressRitmo(state, first.lane, NOW + first.hitAt + 10, rng);
    expect(perfect.events.at(-1)).toMatchObject({
      type: "hit",
      lane: first.lane,
      perfect: true,
      combo: 1,
    });
    expect(perfect.state.score).toBe(150);
    expect(perfect.state.perfects).toBe(1);
    expect(perfect.state.hits).toBe(1);
    expect(perfect.state.notes[0]!.status).toBe("hit");
    state = perfect.state;

    const second = state.notes[1]!;
    const good = pressRitmo(state, second.lane, NOW + second.hitAt + 90, rng);
    expect(good.events.at(-1)).toMatchObject({
      type: "hit",
      lane: second.lane,
      perfect: false,
      combo: 2,
    });
    expect(good.state.score).toBe(150 + 100 + 10);
    expect(good.state.combo).toBe(2);
    expect(good.state.bestCombo).toBe(2);
  });

  it("nota que passa da janela conta erro e zera o combo", () => {
    const rng = createRitmoRng(21);
    let state = startRitmo(NOW, rng);
    const first = state.notes[0]!;
    state = pressRitmo(state, first.lane, NOW + first.hitAt, rng).state;
    expect(state.combo).toBe(1);
    const second = state.notes[1]!;
    const missed = tickRitmo(state, NOW + second.hitAt + RITMO_HIT_WINDOW_MS + 1, rng);
    expect(missed.events).toEqual([{ type: "miss", lane: second.lane, misses: 1 }]);
    expect(missed.state.mistakes).toBe(1);
    expect(missed.state.combo).toBe(0);
    expect(missed.state.notes[1]!.status).toBe("missed");
    expect(missed.state.status).toBe("playing");
  });

  it("aperto vazio ou fora da janela conta erro sem gastar nota", () => {
    const rng = createRitmoRng(31);
    const state = startRitmo(NOW, rng);
    const first = state.notes[0]!;
    const wrong = pressRitmo(state, otherLane(first.lane), NOW + first.hitAt, rng);
    expect(wrong.events.at(-1)).toMatchObject({ type: "wrong", misses: 1 });
    expect(wrong.state.mistakes).toBe(1);
    expect(wrong.state.combo).toBe(0);
    expect(wrong.state.notes[0]!.status).toBe("pending");
    const early = pressRitmo(state, first.lane, NOW + first.hitAt - RITMO_HIT_WINDOW_MS - 1, rng);
    expect(early.state.mistakes).toBe(1);
  });

  it("a terceira falha encerra a partida com mistakes e duração", () => {
    const rng = createRitmoRng(41);
    let state = startRitmo(NOW, rng);
    let lastAt = NOW;
    for (let error = 0; error < RITMO_MAX_MISTAKES; error += 1) {
      lastAt = NOW + 200 + error * 100;
      const note = state.notes[0]!;
      const result = pressRitmo(state, otherLane(note.lane), lastAt, rng);
      expect(result.state.mistakes).toBe(error + 1);
      if (error < RITMO_MAX_MISTAKES - 1) {
        expect(result.state.status).toBe("playing");
      } else {
        expect(result.events.at(-1)).toEqual({ type: "finish" });
      }
      state = result.state;
    }
    expect(state.status).toBe("finished");
    expect(state.finishedAt).toBe(lastAt);
    expect(resultOfRitmo(state)).toMatchObject({ mistakes: 3, score: 0, durationMs: lastAt - NOW });
    expect(pressRitmo(state, 0, lastAt + 100, rng).events).toEqual([]);
  });

  it("no fim dos 18 s encerra mesmo sem erros e preserva o placar", () => {
    const rng = createRitmoRng(51);
    let state = startRitmo(NOW, rng);
    const first = state.notes[0]!;
    state = pressRitmo(state, first.lane, NOW + first.hitAt, rng).state;
    const emptySong = { ...state, notes: [] };
    const end = tickRitmo(emptySong, NOW + RITMO_SONG_MS + 50, rng);
    expect(end.events.at(-1)).toEqual({ type: "finish" });
    expect(end.state.status).toBe("finished");
    expect(end.state.finishedAt).toBe(NOW + RITMO_SONG_MS);
    expect(resultOfRitmo(end.state)).toMatchObject({ hits: 1, durationMs: RITMO_SONG_MS });
  });

  it("encerrar manualmente, estado idle e teto de placar funcionam", () => {
    const rng = createRitmoRng(61);
    let state = startRitmo(NOW, rng);
    const finish = finishRitmo(state, NOW + 4_000);
    expect(finish.events).toEqual([{ type: "finish" }]);
    expect(finish.state.status).toBe("finished");
    expect(resultOfRitmo(finish.state).durationMs).toBe(4_000);
    expect(finishRitmo(finish.state, NOW + 5_000).state).toBe(finish.state);
    expect(pressRitmo(idleRitmo(), 0, NOW, rng).events).toEqual([]);
    const idle = idleRitmo();
    expect(tickRitmo(idle, NOW, rng).state).toBe(idle);
    const nearCap = { ...state, score: RITMO_MAX_SCORE - 5 };
    const first = nearCap.notes[0]!;
    state = pressRitmo(nearCap, first.lane, NOW + first.hitAt, rng).state;
    expect(state.score).toBe(RITMO_MAX_SCORE);
    expect(accuracyOfRitmo({ hits: 3, mistakes: 1 })).toBe(75);
    expect(accuracyOfRitmo({ hits: 0, mistakes: 0 })).toBe(0);
  });
});
