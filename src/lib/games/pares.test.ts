import { describe, expect, it } from "vitest";

import {
  PARES_CARDS,
  PARES_COMPLETE_BONUS,
  PARES_MAX_MISTAKES,
  PARES_MAX_SCORE,
  PARES_MISMATCH_SHOW_MS,
  PARES_PAIRS,
  buildParesDeck,
  createParesRng,
  finishPares,
  flipPares,
  idlePares,
  resultOfPares,
  startPares,
  tickPares,
} from "./pares.js";

const NOW = 1_000_000;

describe("motor do Pares", () => {
  it("embaralha 8 pares determinísticos em 16 cartas", () => {
    const a = buildParesDeck(createParesRng(7));
    const b = buildParesDeck(createParesRng(7));
    const c = buildParesDeck(createParesRng(8));
    expect(a).toHaveLength(PARES_CARDS);
    expect(a).toEqual(b);
    expect(a.map((card) => card.symbol)).not.toEqual(c.map((card) => card.symbol));
    for (let symbol = 0; symbol < PARES_PAIRS; symbol += 1) {
      expect(a.filter((card) => card.symbol === symbol)).toHaveLength(2);
    }
    expect(a.every((card) => !card.matched)).toBe(true);
  });

  it("vira a primeira carta e acerta um par somando pontos e combo", () => {
    const rng = createParesRng(11);
    let state = startPares(NOW, rng);
    const first = state.cards.findIndex((card) => card.symbol === 0);
    const second = state.cards.findIndex((card, index) => index !== first && card.symbol === 0);
    const one = flipPares(state, first, NOW + 100, rng);
    expect(one.events).toEqual([{ type: "flip", index: first }]);
    expect(one.state.flipped).toEqual([first]);
    expect(one.state.score).toBe(0);
    const two = flipPares(one.state, second, NOW + 200, rng);
    expect(two.events).toEqual([
      { type: "flip", index: second },
      { type: "match", indexes: [first, second], points: 100, combo: 1 },
    ]);
    expect(two.state.score).toBe(100);
    expect(two.state.pairsFound).toBe(1);
    expect(two.state.combo).toBe(1);
    expect(two.state.moves).toBe(1);
    expect(two.state.flipped).toEqual([]);
    expect(two.state.cards[first]!.matched).toBe(true);
    expect(two.state.cards[second]!.matched).toBe(true);

    // segundo par seguido ganha bônus de combo
    state = two.state;
    const third = state.cards.findIndex((card) => card.symbol === 1);
    const fourth = state.cards.findIndex((card, index) => index !== third && card.symbol === 1);
    state = flipPares(state, third, NOW + 300, rng).state;
    const matched = flipPares(state, fourth, NOW + 400, rng);
    expect(matched.events[1]).toMatchObject({ type: "match", points: 120, combo: 2 });
    expect(matched.state.score).toBe(220);
    expect(matched.state.bestCombo).toBe(2);
  });

  it("par errado conta erro, trava as cartas e esconde depois do tempo", () => {
    const rng = createParesRng(21);
    let state = startPares(NOW, rng);
    const a = state.cards.findIndex((card) => card.symbol === 0);
    const b = state.cards.findIndex((card) => card.symbol === 1);
    state = flipPares(state, a, NOW + 100, rng).state;
    const mismatch = flipPares(state, b, NOW + 200, rng);
    expect(mismatch.events[1]).toEqual({ type: "mismatch", indexes: [a, b], mistakes: 1 });
    expect(mismatch.state.mistakes).toBe(1);
    expect(mismatch.state.combo).toBe(0);
    expect(mismatch.state.flipped).toEqual([a, b]);
    expect(mismatch.state.hidingAt).toBe(NOW + 200 + PARES_MISMATCH_SHOW_MS);
    expect(mismatch.state.status).toBe("playing");

    const ignored = flipPares(mismatch.state, 0, NOW + 300, rng);
    expect(ignored.state).toBe(mismatch.state);
    expect(ignored.events).toEqual([]);

    // O relógio do HUD avança a cada 250 ms mesmo sem erro escondido.
    const ticked = tickPares(state, NOW + 500, rng);
    expect(ticked.state.lastTickAt).toBe(NOW + 500);
    expect(ticked.state.flipped).toEqual([a]);
    expect(tickPares(ticked.state, NOW + 600, rng).state).toBe(ticked.state);

    const stillShown = tickPares(mismatch.state, NOW + 200 + PARES_MISMATCH_SHOW_MS - 1, rng);
    expect(stillShown.state.flipped).toEqual([a, b]);
    expect(stillShown.state.hidingAt).toBe(mismatch.state.hidingAt);
    const hidden = tickPares(mismatch.state, NOW + 200 + PARES_MISMATCH_SHOW_MS, rng);
    expect(hidden.state.flipped).toEqual([]);
    expect(hidden.state.hidingAt).toBe(0);
    expect(flipPares(hidden.state, a, NOW + 2_000, rng).events).toEqual([
      { type: "flip", index: a },
    ]);
  });

  it("a terceira carta errada encerra com mistakes e duração", () => {
    const rng = createParesRng(31);
    let state = startPares(NOW, rng);
    const a = state.cards.findIndex((card) => card.symbol === 0);
    const b = state.cards.findIndex((card) => card.symbol === 1);
    for (let error = 1; error <= PARES_MAX_MISTAKES; error += 1) {
      const at = NOW + error * 1_000;
      state = flipPares({ ...state, flipped: [], hidingAt: 0 }, a, at, rng).state;
      const result = flipPares(state, b, at + 100, rng);
      expect(result.state.mistakes).toBe(error);
      if (error < PARES_MAX_MISTAKES) {
        expect(result.state.status).toBe("playing");
        expect(result.events.at(-1)).toMatchObject({ type: "mismatch" });
      } else {
        expect(result.events.at(-1)).toEqual({ type: "finish" });
        expect(result.state.status).toBe("finished");
        expect(result.state.finishedAt).toBe(at + 100);
        expect(resultOfPares(result.state)).toMatchObject({
          mistakes: PARES_MAX_MISTAKES,
          pairsFound: 0,
          durationMs: at + 100 - NOW,
        });
      }
      state = result.state;
    }
    expect(flipPares(state, a, NOW + 9_000, rng).events).toEqual([]);
  });

  it("completar os 8 pares dá bônus e encerra com o placar máximo 1560", () => {
    const rng = createParesRng(41);
    let state = startPares(NOW, rng);
    let now = NOW;
    for (let symbol = 0; symbol < PARES_PAIRS; symbol += 1) {
      const first = state.cards.findIndex((card) => card.symbol === symbol);
      const second = state.cards.findIndex(
        (card, index) => index !== first && card.symbol === symbol,
      );
      now += 100;
      state = flipPares(state, first, now, rng).state;
      now += 100;
      state = flipPares(state, second, now, rng).state;
    }
    expect(state.status).toBe("finished");
    expect(state.pairsFound).toBe(PARES_PAIRS);
    expect(state.bestCombo).toBe(PARES_PAIRS);
    const pairTotal = Array.from({ length: PARES_PAIRS }, (_, index) => 100 + index * 20).reduce(
      (sum, value) => sum + value,
      0,
    );
    expect(state.score).toBe(pairTotal + PARES_COMPLETE_BONUS);
    expect(state.score).toBe(1_560);
    expect(resultOfPares(state)).toMatchObject({ pairsFound: 8, moves: 8, durationMs: 1_600 });
    expect(state.score).toBeLessThanOrEqual(PARES_MAX_SCORE);
  });

  it("encerrar manualmente, idle e teto de placar funcionam", () => {
    const rng = createParesRng(51);
    const idle = idlePares();
    expect(flipPares(idle, 0, NOW, rng).events).toEqual([]);
    expect(tickPares(idle, NOW, rng).state).toBe(idle);
    let state = startPares(NOW, rng);
    const finish = finishPares(state, NOW + 3_000);
    expect(finish.events).toEqual([{ type: "finish" }]);
    expect(resultOfPares(finish.state).durationMs).toBe(3_000);
    expect(finishPares(finish.state, NOW + 4_000).state).toBe(finish.state);
    state = { ...state, score: PARES_MAX_SCORE - 10 };
    const a = state.cards.findIndex((card) => card.symbol === 0);
    const b = state.cards.findIndex((card, index) => index !== a && card.symbol === 0);
    state = flipPares(state, a, NOW + 100, rng).state;
    state = flipPares(state, b, NOW + 200, rng).state;
    expect(state.score).toBe(PARES_MAX_SCORE);
  });
});
