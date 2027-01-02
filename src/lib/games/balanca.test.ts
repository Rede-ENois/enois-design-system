import { describe, expect, it } from "vitest";

import type { BalancaState } from "../../types/domain/games/balanca-state.js";
import type { BalancaWeight } from "../../types/domain/games/balanca-weight.js";

import {
  BALANCA_DURATION_MS,
  BALANCA_FALL_MS,
  BALANCA_FIRST_SPAWN_MS,
  BALANCA_FULCRUM_LIMIT,
  BALANCA_MAX_MISTAKES,
  BALANCA_SETTLE_MS,
  BALANCA_SETTLE_POINTS,
  BALANCA_TIP_LIMIT,
  balanceTorque,
  createBalancaRng,
  finishBalanca,
  idleBalanca,
  nudgeFulcrum,
  resultOfBalanca,
  setFulcrum,
  startBalanca,
  tickBalanca,
} from "./balanca.js";

const NOW = 1_000;

function weight(overrides: Partial<BalancaWeight> = {}): BalancaWeight {
  return {
    id: 1,
    x: 0,
    weight: 1,
    landAt: NOW - 1_000,
    landedAt: NOW - 1_000,
    ...overrides,
  };
}

function playingState(overrides: Partial<BalancaState> = {}): BalancaState {
  return {
    ...idleBalanca(),
    status: "playing",
    startedAt: NOW,
    lastTickAt: NOW,
    nextSpawnAt: NOW + 60_000,
    ...overrides,
  };
}

describe("motor da Balança", () => {
  it("começa parado com apoio no centro e respeita o limite do apoio e o teclado", () => {
    const idle = idleBalanca();
    expect(idle.status).toBe("idle");
    expect(idle.fulcrum).toBe(0);
    expect(resultOfBalanca(idle)).toEqual({ score: 0, settled: 0, mistakes: 0, durationMs: 0 });
    expect(setFulcrum(idle, 0.4)).toBe(idle);
    expect(tickBalanca(idle, NOW + 16, createBalancaRng(1)).state).toBe(idle);
    expect(finishBalanca(idle, NOW).state).toBe(idle);

    const state = startBalanca(NOW, createBalancaRng(1));
    expect(setFulcrum(state, 5).fulcrum).toBe(BALANCA_FULCRUM_LIMIT);
    expect(setFulcrum(state, -5).fulcrum).toBe(-BALANCA_FULCRUM_LIMIT);
    const nudged = nudgeFulcrum(state, 1, 100);
    expect(nudged.fulcrum).toBeGreaterThan(0);
    expect(nudgeFulcrum(nudged, -1, 50).fulcrum).toBeLessThan(nudged.fulcrum);
    expect(nudgeFulcrum(state, 0, 100)).toBe(state);
  });

  it("calcula o torque só com pesos pousados e acha o apoio de equilíbrio", () => {
    const landed = [weight({ id: 1, x: 0.5, weight: 2 }), weight({ id: 2, x: -0.5, weight: 1 })];
    expect(balanceTorque(landed, 0, NOW)).toBeCloseTo(0.5, 5);
    expect(balanceTorque(landed, 0.2, NOW)).toBeCloseTo(-0.1, 5);
    const falling = weight({ id: 3, x: 0.9, weight: 3, landAt: NOW + 400, landedAt: null });
    expect(balanceTorque([...landed, falling], 0, NOW)).toBeCloseTo(0.5, 5);
    expect(balanceTorque([...landed, falling], 0, NOW + 400)).toBeCloseTo(3.2, 5);
    // O apoio no centro de massa zera o torque.
    const com = (0.5 * 2 + -0.5 * 1) / 3;
    expect(balanceTorque(landed, com, NOW)).toBeCloseTo(0, 5);
  });

  it("gera pesos determinísticos pela seed, com queda antes de pousar", () => {
    const deterministic = (seed: number) => {
      const rng = createBalancaRng(seed);
      let state = startBalanca(NOW, rng);
      let now = NOW;
      const ids: number[] = [];
      const kinds: string[] = [];
      for (let frame = 0; frame < 320; frame += 1) {
        // Pré-posiciona o apoio no centro de massa de todos os pesos visíveis (inclusive caindo).
        if (state.weights.length > 0) {
          const total = state.weights.reduce((sum, item) => sum + item.weight, 0);
          const com = state.weights.reduce((sum, item) => sum + item.weight * item.x, 0) / total;
          state = setFulcrum(state, com);
        }
        now += 16;
        const result = tickBalanca(state, now, rng);
        state = result.state;
        for (const event of result.events) {
          if (event.type === "spawn") {
            ids.push(event.id);
            kinds.push(`${event.weight}:${event.x.toFixed(3)}`);
          }
        }
      }
      return { ids, kinds, state };
    };
    const first = deterministic(7);
    const second = deterministic(7);
    expect(first.ids).toEqual(second.ids);
    expect(first.kinds).toEqual(second.kinds);
    expect(first.ids.length).toBeGreaterThanOrEqual(1);
    expect(first.ids[0]).toBe(1);
    expect(first.state.settled).toBeGreaterThan(0);
    expect(first.state.mistakes).toBe(0);

    // Primeiro spawn acontece em 800 ms e o peso só conta depois de cair (700 ms).
    const early = tickBalanca(
      startBalanca(NOW, createBalancaRng(3)),
      NOW + BALANCA_FIRST_SPAWN_MS,
      createBalancaRng(3),
    );
    expect(early.events.some((event) => event.type === "spawn")).toBe(true);
    expect(early.state.weights[0]!.landAt).toBe(NOW + BALANCA_FIRST_SPAWN_MS + BALANCA_FALL_MS);
    expect(early.state.weights[0]!.landedAt).toBeNull();
  });

  it("peso equilibrado por 1,8 s some, soma 50 e a distância rende 10 pts/s", () => {
    const state = playingState({
      startedAt: NOW - 5_000,
      lastTickAt: NOW - 16,
      weights: [
        weight({
          id: 4,
          x: 0.1,
          weight: 2,
          landAt: NOW - BALANCA_SETTLE_MS - 100,
          landedAt: NOW - BALANCA_SETTLE_MS - 100,
        }),
      ],
    });
    const result = tickBalanca(state, NOW, createBalancaRng(1));
    expect(result.events.some((event) => event.type === "settle")).toBe(true);
    expect(result.state.settled).toBe(1);
    expect(result.state.bonusScore).toBe(BALANCA_SETTLE_POINTS);
    expect(result.state.weights).toHaveLength(0);
    // 5 s de sobrevivência = 50 + 50 do peso estabilizado.
    expect(result.state.score).toBe(100);

    const stillFalling = playingState({
      startedAt: NOW - 2_000,
      lastTickAt: NOW - 16,
      weights: [
        weight({
          id: 5,
          landAt: NOW - 300,
          landedAt: null,
        }),
      ],
    });
    const notYet = tickBalanca(stillFalling, NOW, createBalancaRng(1));
    expect(notYet.state.settled).toBe(0);
    expect(notYet.state.weights[0]!.landedAt).toBe(NOW - 300);
  });

  it("desequilíbrio derruba os pesos, soma erro e o 3º encerra a partida", () => {
    let state = playingState({
      weights: [weight({ id: 1, x: 0.8, weight: 3 })],
    });
    let now = NOW;
    let result = tickBalanca(state, now + 16, createBalancaRng(1));
    state = result.state;
    expect(result.events.some((event) => event.type === "tip")).toBe(true);
    expect(state.mistakes).toBe(1);
    expect(state.weights).toHaveLength(0);
    expect(state.status).toBe("playing");

    // Com o apoio embaixo do peso, não há desequilíbrio.
    const balanced = playingState({
      fulcrum: 0.8,
      weights: [weight({ id: 2, x: 0.8, weight: 3 })],
    });
    const safe = tickBalanca(balanced, now + 32, createBalancaRng(1));
    expect(safe.state.mistakes).toBe(0);

    for (let tip = 2; tip <= BALANCA_MAX_MISTAKES; tip += 1) {
      now += 16;
      const next = {
        ...playingState({
          mistakes: tip - 1,
          weights: [weight({ id: 20 + tip, x: 0.9, weight: 3 })],
        }),
        startedAt: NOW,
      };
      result = tickBalanca(next, now, createBalancaRng(1));
      state = result.state;
      expect(state.mistakes).toBe(tip);
    }
    expect(state.status).toBe("finished");
    expect(state.finishReason).toBe("mistakes");
    expect(resultOfBalanca(state).mistakes).toBe(BALANCA_MAX_MISTAKES);
    // Limite do torque: 3 * 0,9 = 2,7 > 1,25.
    expect(Math.abs(3 * 0.9)).toBeGreaterThan(BALANCA_TIP_LIMIT);
  });

  it("termina aos 60 s com 600 de sobrevivência e mantém pontos no fim manual", () => {
    const state = playingState({ bonusScore: 100, settled: 2 });
    const timedOut = tickBalanca(state, NOW + BALANCA_DURATION_MS, createBalancaRng(1));
    expect(timedOut.state.status).toBe("finished");
    expect(timedOut.state.finishReason).toBe("time");
    expect(timedOut.state.score).toBe(700);
    expect(resultOfBalanca(timedOut.state)).toEqual({
      score: 700,
      settled: 2,
      mistakes: 0,
      durationMs: BALANCA_DURATION_MS,
    });

    const manual = finishBalanca(
      playingState({ startedAt: NOW - 4_000, score: 140, settled: 1, bonusScore: 50 }),
      NOW,
    );
    expect(manual.state.finishReason).toBe("manual");
    expect(resultOfBalanca(manual.state)).toEqual({
      score: 140,
      settled: 1,
      mistakes: 0,
      durationMs: 4_000,
    });
    expect(finishBalanca(manual.state, NOW + 100).state).toBe(manual.state);
  });

  it("teclado move o apoio por quadro de até 250 ms, igual a passos curtos", () => {
    const state = startBalanca(NOW, createBalancaRng(1));
    const big = nudgeFulcrum(state, 1, 250);
    const small = nudgeFulcrum(nudgeFulcrum(state, 1, 125), 1, 125);
    expect(big.fulcrum).toBeCloseTo(small.fulcrum, 10);
    const capped = nudgeFulcrum(state, 1, 1_000);
    expect(capped.fulcrum).toBeCloseTo(big.fulcrum, 10);
  });
});
