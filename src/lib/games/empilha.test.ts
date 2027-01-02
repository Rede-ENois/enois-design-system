import { describe, expect, it } from "vitest";

import type { EmpilhaState } from "../../types/domain/games/empilha-state.js";

import {
  EMPILHA_MAX_MISTAKES,
  EMPILHA_MAX_SCORE,
  EMPILHA_MIN_WIDTH,
  EMPILHA_START_WIDTH,
  accuracyOfEmpilha,
  createEmpilhaRng,
  dropEmpilha,
  empilhaSpeed,
  finishEmpilha,
  idleEmpilha,
  resultOfEmpilha,
  startEmpilha,
  tickEmpilha,
} from "./empilha.js";

const NOW = 1_000_000;

function dropAt(state: EmpilhaState, x: number, rng: () => number, now = state.lastTickAt) {
  return dropEmpilha({ ...state, movingX: x, lastTickAt: now }, now, rng);
}

describe("motor do Empilha", () => {
  it("começa com base central e bloco deslizante numa borda", () => {
    const state = startEmpilha(NOW, createEmpilhaRng(7));
    expect(state.status).toBe("playing");
    expect(state.blocks).toHaveLength(1);
    expect(state.blocks[0]).toMatchObject({ x: 0.5, width: EMPILHA_START_WIDTH });
    expect(state.width).toBe(EMPILHA_START_WIDTH);
    expect(state.misses).toBe(0);
    expect(state.score).toBe(0);
    expect(
      state.movingX === EMPILHA_START_WIDTH / 2 || state.movingX === 1 - EMPILHA_START_WIDTH / 2,
    ).toBe(true);
    expect(state.direction === 1 || state.direction === -1).toBe(true);
  });

  it("o bloco anda de um lado ao outro e quica nas bordas", () => {
    const rng = createEmpilhaRng(11);
    let state = startEmpilha(NOW, rng);
    const start = state.movingX;
    const moved = tickEmpilha(state, NOW + 200, rng);
    expect(moved.state.movingX).not.toBe(start);
    state = moved.state;
    const min = state.width / 2;
    const max = 1 - state.width / 2;
    for (let i = 1; i <= 60; i += 1) {
      state = tickEmpilha(state, NOW + 200 + i * 100, rng).state;
      expect(state.movingX).toBeGreaterThanOrEqual(min - 1e-9);
      expect(state.movingX).toBeLessThanOrEqual(max + 1e-9);
    }
  });

  it("acertar o centro mantém a largura, soma bônus e aumenta o combo", () => {
    const rng = createEmpilhaRng(21);
    let state = startEmpilha(NOW, rng);
    const first = dropAt(state, state.towerX, rng, NOW + 500);
    expect(first.events[0]).toMatchObject({ type: "place", perfect: true, points: 100, combo: 1 });
    state = first.state;
    expect(state.width).toBe(EMPILHA_START_WIDTH);
    expect(state.towerX).toBe(0.5);
    expect(state.score).toBe(100);
    expect(state.placed).toBe(1);
    expect(state.perfects).toBe(1);
    expect(state.blocks).toHaveLength(2);

    const second = dropAt(state, state.towerX, rng, NOW + 800);
    expect(second.events[0]).toMatchObject({ type: "place", perfect: true, points: 110, combo: 2 });
    expect(second.state.score).toBe(210);
    expect(second.state.bestCombo).toBe(2);
    expect(second.state.width).toBe(EMPILHA_START_WIDTH);
  });

  it("fora do centro apara a sobra, reduz a largura e zera o combo", () => {
    const rng = createEmpilhaRng(31);
    let state = startEmpilha(NOW, rng);
    state = dropAt(state, state.towerX, rng).state;
    const shifted = dropAt(state, state.towerX + 0.1, rng);
    const event = shifted.events[0];
    expect(event).toMatchObject({ type: "place", perfect: false, combo: 0 });
    expect(shifted.state.width).toBeCloseTo(EMPILHA_START_WIDTH - 0.1, 5);
    expect(shifted.state.towerX).toBeCloseTo(0.55, 5);
    expect(shifted.state.combo).toBe(0);
    expect(shifted.state.score).toBeGreaterThan(100);
    expect(shifted.state.score).toBeLessThan(210);
    if (event?.type === "place") {
      expect(event.points).toBe(
        Math.round(100 * ((EMPILHA_START_WIDTH - 0.1) / EMPILHA_START_WIDTH)),
      );
    }
  });

  it("a largura nunca fica menor que o piso mínimo", () => {
    const rng = createEmpilhaRng(41);
    let state: EmpilhaState = { ...startEmpilha(NOW, rng), width: 0.14, towerX: 0.5 };
    state = dropAt(state, 0.5 + 0.135, rng).state;
    expect(state.width).toBe(EMPILHA_MIN_WIDTH);
    expect(state.placed).toBe(1);
  });

  it("bloco que não toca a torre conta erro e a terceira perda encerra com duração", () => {
    const rng = createEmpilhaRng(51);
    let state: EmpilhaState = { ...startEmpilha(NOW, rng), width: 0.2, towerX: 0.5 };
    const far = state.towerX > 0.5 ? 0.1 : 0.9;
    const miss = dropEmpilha({ ...state, movingX: far, lastTickAt: NOW }, NOW, rng);
    expect(miss.events).toEqual([{ type: "miss", x: far, misses: 1 }]);
    expect(miss.state.misses).toBe(1);
    expect(miss.state.combo).toBe(0);
    expect(miss.state.status).toBe("playing");
    expect(miss.state.blocks).toEqual(state.blocks);
    state = miss.state;

    const secondFar = state.towerX > 0.5 ? 0.1 : 0.9;
    const second = dropEmpilha(
      { ...state, movingX: secondFar, lastTickAt: NOW + 100 },
      NOW + 100,
      rng,
    );
    expect(second.state.misses).toBe(2);
    expect(second.state.status).toBe("playing");
    state = second.state;

    const thirdFar = state.towerX > 0.5 ? 0.1 : 0.9;
    const third = dropEmpilha(
      { ...state, movingX: thirdFar, lastTickAt: NOW + 300 },
      NOW + 300,
      rng,
    );
    expect(third.events.map((event) => event.type)).toEqual(["miss", "finish"]);
    expect(third.state.status).toBe("finished");
    expect(third.state.misses).toBe(EMPILHA_MAX_MISTAKES);
    expect(third.state.finishedAt).toBe(NOW + 300);
    expect(resultOfEmpilha(third.state)).toMatchObject({
      score: 0,
      mistakes: EMPILHA_MAX_MISTAKES,
      durationMs: 300,
    });
    expect(dropEmpilha(third.state, NOW + 500, rng).events).toEqual([]);
  });

  it("encerrar manualmente preserva a torre e a duração real", () => {
    const rng = createEmpilhaRng(61);
    let state = startEmpilha(NOW, rng);
    state = dropAt(state, state.towerX, rng, NOW + 100).state;
    const finish = finishEmpilha(state, NOW + 4_200);
    expect(finish.events).toEqual([{ type: "finish" }]);
    expect(finish.state.status).toBe("finished");
    expect(finish.state.blocks).toHaveLength(2);
    expect(resultOfEmpilha(finish.state)).toMatchObject({
      score: 100,
      placed: 1,
      durationMs: 4_200,
    });
    expect(finishEmpilha(finish.state, NOW + 5_000).state).toBe(finish.state);
    expect(resultOfEmpilha(idleEmpilha()).durationMs).toBe(0);
    expect(dropEmpilha(idleEmpilha(), NOW, rng).events).toEqual([]);
  });

  it("a velocidade e o placar sobem com a torre e respeitam o teto", () => {
    expect(empilhaSpeed(0)).toBeLessThan(empilhaSpeed(10));
    expect(empilhaSpeed(100)).toBe(1.8);
    const rng = createEmpilhaRng(71);
    const base = startEmpilha(NOW, rng);
    const slow = tickEmpilha(
      { ...base, direction: 1, movingX: 0.5, lastTickAt: NOW },
      NOW + 100,
      rng,
    );
    const fast = tickEmpilha(
      { ...base, placed: 10, direction: 1, movingX: 0.5, lastTickAt: NOW },
      NOW + 100,
      rng,
    );
    expect(fast.state.movingX - 0.5).toBeGreaterThan(slow.state.movingX - 0.5);

    const nearCap = { ...base, score: EMPILHA_MAX_SCORE - 10 };
    const capped = dropAt(nearCap, nearCap.towerX, rng);
    expect(capped.state.score).toBe(EMPILHA_MAX_SCORE);
    expect(accuracyOfEmpilha({ placed: 3, misses: 1 })).toBe(75);
    expect(accuracyOfEmpilha({ placed: 0, misses: 0 })).toBe(0);
  });

  it("é determinístico com a mesma seed", () => {
    const a = startEmpilha(NOW, createEmpilhaRng(99));
    const b = startEmpilha(NOW, createEmpilhaRng(99));
    expect([a.movingX, a.direction]).toEqual([b.movingX, b.direction]);
    const fromRight = startEmpilha(NOW, () => 0.9);
    expect(fromRight.direction).toBe(-1);
    expect(fromRight.movingX).toBeCloseTo(1 - EMPILHA_START_WIDTH / 2, 5);
  });

  it("um quadro de 250 ms move o bloco igual a passos curtos (independente de FPS)", () => {
    const rngBig = createEmpilhaRng(11);
    const big = tickEmpilha(startEmpilha(NOW, rngBig), NOW + 250, rngBig);
    const rngSmall = createEmpilhaRng(11);
    let small = startEmpilha(NOW, rngSmall);
    for (let passo = 1; passo <= 25; passo += 1) {
      small = tickEmpilha(small, NOW + passo * 10, rngSmall).state;
    }
    expect(big.state.movingX).toBeCloseTo(small.movingX, 10);
    expect(big.state.direction).toBe(small.direction);
    const capped = tickEmpilha(
      startEmpilha(NOW, createEmpilhaRng(11)),
      NOW + 1_000,
      createEmpilhaRng(11),
    );
    expect(capped.state.movingX).toBeCloseTo(
      tickEmpilha(startEmpilha(NOW, createEmpilhaRng(11)), NOW + 250, createEmpilhaRng(11)).state
        .movingX,
      10,
    );
  });
});
