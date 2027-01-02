import { describe, expect, it } from "vitest";

import type { PulaEntity } from "../../types/domain/games/pula-entity.js";
import type { PulaState } from "../../types/domain/games/pula-state.js";

import {
  PULA_BIRD_Y,
  PULA_COIN_POINTS,
  PULA_DURATION_MS,
  PULA_GROUND_OBSTACLE_H,
  PULA_GROUND_Y,
  PULA_MAX_MISTAKES,
  PULA_MAX_SPEED,
  PULA_PLAYER_STAND_Y,
  PULA_PLAYER_X,
  PULA_SPEED_GAIN_PER_SEC,
  createPulaRng,
  finishPula,
  idlePula,
  jumpPula,
  pulaSpeed,
  resultOfPula,
  startPula,
  tickPula,
} from "./pula.js";

const NOW = 1_000;

function entity(overrides: Partial<PulaEntity> = {}): PulaEntity {
  return {
    id: 99,
    kind: "obstacle",
    x: PULA_PLAYER_X,
    y: PULA_GROUND_Y - PULA_GROUND_OBSTACLE_H / 2,
    resolved: false,
    ...overrides,
  };
}

function playingState(overrides: Partial<PulaState> = {}): PulaState {
  return {
    ...idlePula(),
    status: "playing",
    startedAt: NOW,
    lastTickAt: NOW,
    nextObstacleAt: NOW + 60_000,
    nextCoinAt: NOW + 60_000,
    ...overrides,
  };
}

describe("motor do Pula", () => {
  it("começa parado e a velocidade sobe de 0,42 até o teto de 0,9 em 60 s", () => {
    const idle = idlePula();
    expect(idle.status).toBe("idle");
    expect(idle.playerY).toBe(PULA_PLAYER_STAND_Y);
    expect(idle.grounded).toBe(true);
    expect(resultOfPula(idle)).toEqual({ score: 0, coins: 0, mistakes: 0, durationMs: 0 });
    expect(jumpPula(idle).state).toBe(idle);
    expect(tickPula(idle, NOW + 16, createPulaRng(1)).state).toBe(idle);
    expect(finishPula(idle, NOW).state).toBe(idle);

    expect(pulaSpeed(0)).toBeCloseTo(0.42, 5);
    expect(pulaSpeed(30_000)).toBeCloseTo(0.42 + 30 * PULA_SPEED_GAIN_PER_SEC, 5);
    expect(pulaSpeed(60_000)).toBeCloseTo(PULA_MAX_SPEED, 5);
    expect(pulaSpeed(120_000)).toBe(PULA_MAX_SPEED);
  });

  it("pula só com o corredor no chão, sobe e volta ao chão pela gravidade", () => {
    const state = startPula(NOW, createPulaRng(2));
    const jumped = jumpPula(state);
    expect(jumped.events).toEqual([{ type: "jump" }]);
    expect(jumped.state.grounded).toBe(false);
    expect(jumped.state.vy).toBeLessThan(0);
    expect(jumpPula(jumped.state).state).toBe(jumped.state);

    let current = jumped.state;
    let lowest = PULA_PLAYER_STAND_Y;
    let now = NOW;
    for (let frame = 0; frame < 80 && !current.grounded; frame += 1) {
      now += 16;
      current = tickPula(current, now, createPulaRng(2)).state;
      lowest = Math.min(lowest, current.playerY);
    }
    expect(lowest).toBeLessThan(PULA_PLAYER_STAND_Y - 0.1);
    expect(current.grounded).toBe(true);
    expect(current.playerY).toBe(PULA_PLAYER_STAND_Y);
    expect(current.vy).toBe(0);
  });

  it("tropeçar em obstáculo soma erro, dá invulnerabilidade curta e o 3º encerra", () => {
    let state = playingState({ entities: [entity()] });
    let now = NOW;
    now += 16;
    let result = tickPula(state, now, createPulaRng(3));
    state = result.state;
    expect(result.events.some((event) => event.type === "hit")).toBe(true);
    expect(state.mistakes).toBe(1);
    expect(state.entities).toHaveLength(0);

    // Durante a invulnerabilidade, outro obstáculo não conta de novo.
    const protectedState = {
      ...playingState({ entities: [entity({ id: 2 })], invulnerableUntil: now + 500 }),
    };
    const during = tickPula(protectedState, now + 16, createPulaRng(3));
    expect(during.state.mistakes).toBe(0);
    expect(during.events.some((event) => event.type === "hit")).toBe(false);

    // Passada a invulnerabilidade, mais dois tropeços encerram a partida.
    for (let hit = 2; hit <= PULA_MAX_MISTAKES; hit += 1) {
      const next = {
        ...playingState({
          mistakes: hit - 1,
          entities: [entity({ id: 10 + hit })],
          invulnerableUntil: 0,
        }),
        startedAt: state.startedAt,
      };
      now += 32;
      result = tickPula(next, now, createPulaRng(3));
      state = result.state;
      expect(state.mistakes).toBe(hit);
    }
    expect(state.status).toBe("finished");
    expect(state.finishReason).toBe("mistakes");
    expect(result.events.some((event) => event.type === "finish")).toBe(true);
    expect(resultOfPula(state).mistakes).toBe(PULA_MAX_MISTAKES);
  });

  it("ave só machuca quem está no ar; no chão o corredor passa por baixo", () => {
    const grounded = playingState({
      entities: [entity({ kind: "bird", x: PULA_PLAYER_X, y: PULA_BIRD_Y })],
    });
    const safe = tickPula(grounded, NOW + 16, createPulaRng(4));
    expect(safe.state.mistakes).toBe(0);
    expect(safe.events.some((event) => event.type === "hit")).toBe(false);

    const airborne = playingState({
      playerY: PULA_BIRD_Y + 0.02,
      vy: 0.2,
      grounded: false,
      entities: [entity({ kind: "bird", x: PULA_PLAYER_X, y: PULA_BIRD_Y })],
    });
    const hit = tickPula(airborne, NOW + 16, createPulaRng(4));
    expect(hit.state.mistakes).toBe(1);
    expect(hit.events.some((event) => event.type === "hit")).toBe(true);
  });

  it("coletar moeda soma 100 e a distância rende 10 pts por segundo", () => {
    const state = playingState({
      startedAt: NOW - 3_000,
      lastTickAt: NOW - 16,
      entities: [entity({ kind: "coin", x: PULA_PLAYER_X, y: PULA_PLAYER_STAND_Y })],
    });
    const result = tickPula(state, NOW, createPulaRng(5));
    expect(result.events.some((event) => event.type === "coin")).toBe(true);
    expect(result.state.coins).toBe(1);
    expect(result.state.bonusScore).toBe(PULA_COIN_POINTS);
    // 3 s de distância = 30 + 100 da moeda.
    expect(result.state.score).toBe(130);
    expect(result.state.entities).toHaveLength(0);
  });

  it("termina aos 60 s com 600 de distância e mantém pontuação no fim manual", () => {
    const state = playingState({ bonusScore: 0 });
    const timedOut = tickPula(state, NOW + PULA_DURATION_MS, createPulaRng(6));
    expect(timedOut.state.status).toBe("finished");
    expect(timedOut.state.finishReason).toBe("time");
    expect(timedOut.state.score).toBe(600);
    expect(timedOut.events.some((event) => event.type === "finish")).toBe(true);
    expect(resultOfPula(timedOut.state)).toEqual({
      score: 600,
      coins: 0,
      mistakes: 0,
      durationMs: PULA_DURATION_MS,
    });

    const manual = finishPula(
      playingState({ startedAt: NOW - 5_000, score: 250, bonusScore: 100, coins: 1 }),
      NOW,
    );
    expect(manual.state.finishReason).toBe("manual");
    expect(manual.state.score).toBe(250);
    expect(resultOfPula(manual.state)).toEqual({
      score: 250,
      coins: 1,
      mistakes: 0,
      durationMs: 5_000,
    });
    expect(finishPula(manual.state, NOW + 100).state).toBe(manual.state);
  });

  it("spawns são determinísticos pela seed e incluem obstáculos e moedas", () => {
    const run = (seed: number) => {
      let state = startPula(NOW, createPulaRng(seed));
      state = { ...state, invulnerableUntil: Number.MAX_SAFE_INTEGER };
      let now = NOW;
      for (let frame = 0; frame < 190; frame += 1) {
        now += 16;
        state = tickPula(state, now, createPulaRng(seed)).state;
      }
      return state;
    };
    const first = run(7);
    const second = run(7);
    expect(first.entities.map((item) => [item.kind, item.id])).toEqual(
      second.entities.map((item) => [item.kind, item.id]),
    );
    expect(first.nextEntityId).toBe(second.nextEntityId);
    expect(first.nextEntityId).toBeGreaterThanOrEqual(3);
    expect(first.entities.some((item) => item.kind === "coin")).toBe(true);
    expect(first.entities.every((item) => item.x <= 1.08)).toBe(true);
  });

  it("um quadro de 250 ms avança o pulo igual a passos de 10 ms (independente de FPS)", () => {
    const rng = createPulaRng(3);
    const jumped = jumpPula(playingState()).state;
    const big = tickPula(jumped, NOW + 250, rng);
    let small = jumped;
    for (let passo = 1; passo <= 25; passo += 1) {
      small = tickPula(small, NOW + passo * 10, rng).state;
    }
    expect(big.state.playerY).toBeCloseTo(small.playerY, 2);
    expect(big.state.vy).toBeCloseTo(small.vy, 2);
    expect(big.state.grounded).toBe(small.grounded);
  });
});
