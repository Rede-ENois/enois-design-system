import { describe, expect, it } from "vitest";

import type { TracoState } from "../../types/domain/games/traco-state.js";

import {
  TRACO_BALL_RADIUS,
  TRACO_CUP_RADIUS,
  TRACO_DURATION_MS,
  TRACO_MAX_MISTAKES,
  TRACO_MAX_SCORE,
  TRACO_ROOM_POINTS,
  TRACO_STROKE_MAX_POINTS,
  beginTracoStroke,
  clearTracoStroke,
  createTracoRng,
  extendTracoStroke,
  finishTraco,
  generateTracoRoom,
  idleTraco,
  launchTraco,
  resultOfTraco,
  startTraco,
  tickTraco,
} from "./traco.js";

const NOW = 1_000;

function drawRamp(state: TracoState): TracoState {
  let next = beginTracoStroke(state, state.startX - 0.025, state.startY + 0.045);
  next = extendTracoStroke(next, state.cupX - 0.035, state.cupY - 0.03);
  return next;
}

function drawTinyLine(state: TracoState): TracoState {
  let next = beginTracoStroke(state, state.startX, state.startY + 0.04);
  next = extendTracoStroke(next, state.startX + 0.04, state.startY + 0.04);
  return next;
}

describe("motor do Traço", () => {
  it("começa parado e a primeira sala é sempre simples (sem obstáculos, cesta fixa)", () => {
    const idle = idleTraco();
    expect(idle.status).toBe("idle");
    expect(resultOfTraco(idle)).toEqual({ score: 0, rooms: 0, mistakes: 0, durationMs: 0 });
    expect(beginTracoStroke(idle, 0.5, 0.5)).toBe(idle);
    expect(launchTraco(idle, NOW).state).toBe(idle);
    expect(tickTraco(idle, NOW + 16, createTracoRng(1)).state).toBe(idle);
    expect(finishTraco(idle, NOW).state).toBe(idle);

    const started = startTraco(NOW, createTracoRng(7));
    expect(started.status).toBe("playing");
    expect(started.rooms).toBe(0);
    expect(started.flying).toBe(false);
    expect(started.stroke).toEqual([]);
    expect(started.obstacles).toEqual([]);
    expect(started.cupX).toBe(0.78);
    expect(started.cupY).toBe(0.72);
    expect(started.startX).toBeGreaterThanOrEqual(0.18);
    expect(started.startX).toBeLessThanOrEqual(0.24);
    expect(started.ballX).toBe(started.startX);
    expect(started.ballY).toBe(started.startY);
  });

  it("desenhar o traço limita pontos, ignora pontos colados e reinicia no toque novo", () => {
    let state = startTraco(NOW, createTracoRng(1));
    state = beginTracoStroke(state, -1, 2);
    expect(state.stroke).toEqual([{ x: 0.02, y: 0.98 }]);
    state = extendTracoStroke(state, 0.025, 0.98);
    expect(state.stroke).toHaveLength(1); // colado (< 0.012): ignora
    state = extendTracoStroke(state, 0.2, 0.5);
    expect(state.stroke).toHaveLength(2);
    state = extendTracoStroke(state, 0.4, 0.6);
    expect(state.stroke).toHaveLength(3);

    const redrawn = beginTracoStroke(state, 0.3, 0.3);
    expect(redrawn.stroke).toEqual([{ x: 0.3, y: 0.3 }]);
    expect(clearTracoStroke(redrawn).stroke).toEqual([]);

    let long = state;
    for (let index = 0; index < TRACO_STROKE_MAX_POINTS + 20; index++) {
      long = extendTracoStroke(long, 0.02 + ((index * 0.01) % 0.9), 0.02 + ((index * 0.013) % 0.9));
    }
    expect(long.stroke.length).toBe(TRACO_STROKE_MAX_POINTS);
    expect(extendTracoStroke({ ...state, flying: true }, 0.5, 0.5)).toEqual({
      ...state,
      flying: true,
    });
  });

  it("soltar a bola exige um traço com pelo menos dois pontos e dispara o voo", () => {
    const state = startTraco(NOW, createTracoRng(2));
    const onePoint = beginTracoStroke(state, state.startX, state.startY + 0.04);
    expect(launchTraco(onePoint, NOW).state).toBe(onePoint);

    const withLine = extendTracoStroke(onePoint, state.startX + 0.06, state.startY + 0.04);
    const launched = launchTraco(withLine, NOW);
    expect(launched.events).toEqual([{ type: "launch" }]);
    expect(launched.state.flying).toBe(true);
    expect(launched.state.ballX).toBe(state.startX);
    expect(launched.state.ballY).toBe(state.startY);
    expect(launchTraco(launched.state, NOW + 16).state).toBe(launched.state);
  });

  it("rampa simples leva a bola à cesta, soma 200 e abre a sala seguinte", () => {
    for (let seed = 1; seed <= 8; seed++) {
      const rng = createTracoRng(seed);
      let state = startTraco(NOW, rng);
      const withRamp = drawRamp(state);
      const launched = launchTraco(withRamp, NOW);
      state = launched.state;
      let solved = false;
      let roomEvent: { points: number; room: number } | null = null;
      for (let frame = 1; frame <= 400 && !solved; frame++) {
        const result = tickTraco(state, NOW + frame * 16, rng);
        state = result.state;
        const event = result.events.find((item) => item.type === "room");
        if (event && event.type === "room") {
          solved = true;
          roomEvent = { points: event.points, room: event.room };
        }
      }
      expect(solved).toBe(true);
      expect(roomEvent).toEqual({ points: TRACO_ROOM_POINTS, room: 1 });
      expect(state.rooms).toBe(1);
      expect(state.score).toBe(TRACO_ROOM_POINTS);
      expect(state.mistakes).toBe(0);
      expect(state.flying).toBe(false);
      expect(state.stroke).toEqual([]);
      expect(state.ballX).toBe(state.startX);
      expect(state.ballY).toBe(state.startY);
    }
  });

  it("bola que para fora da cesta conta erro, volta ao início e o 3º erro encerra", () => {
    const rng = createTracoRng(5);
    let state = startTraco(NOW, rng);
    let now = NOW;
    for (let mistake = 1; mistake <= TRACO_MAX_MISTAKES; mistake++) {
      state = launchTraco(drawTinyLine(state), now).state;
      let missed = false;
      for (let frame = 1; frame <= 600 && !missed; frame++) {
        now += 16;
        const result = tickTraco(state, now, rng);
        state = result.state;
        if (result.events.some((event) => event.type === "miss")) missed = true;
      }
      expect(missed).toBe(true);
      expect(state.mistakes).toBe(mistake);
      expect(state.flying).toBe(false);
      expect(state.stroke).toEqual([]);
      expect(state.ballX).toBe(state.startX);
      expect(state.ballY).toBe(state.startY);
      if (mistake < TRACO_MAX_MISTAKES) expect(state.status).toBe("playing");
    }
    expect(state.status).toBe("finished");
    expect(state.finishReason).toBe("mistakes");
    expect(resultOfTraco(state).mistakes).toBe(TRACO_MAX_MISTAKES);
    expect(tickTraco(state, now + 16, rng).state).toBe(state);
  });

  it("obstáculo fixo barra a bola e a empurra para fora dele", () => {
    const state: TracoState = {
      ...idleTraco(),
      status: "playing",
      flying: true,
      startX: 0.2,
      startY: 0.2,
      cupX: 0.8,
      cupY: 0.8,
      ballX: 0.4,
      ballY: 0.38,
      vx: 0,
      vy: 0.8,
      obstacles: [{ x: 0.3, y: 0.4, w: 0.2, h: 0.05 }],
      startedAt: NOW,
      lastTickAt: NOW,
    };
    const result = tickTraco(state, NOW + 16, createTracoRng(3));
    expect(result.state.ballY).toBeLessThanOrEqual(0.4 - TRACO_BALL_RADIUS + 0.001);
    expect(result.state.mistakes).toBe(0);
    expect(result.state.rooms).toBe(0);
  });

  it("encerra aos 60 s, mantém a pontuação no fim manual e respeita o teto", () => {
    const state: TracoState = {
      ...startTraco(NOW, createTracoRng(4)),
      rooms: 3,
      score: 600,
    };
    const timedOut = tickTraco(state, NOW + TRACO_DURATION_MS, createTracoRng(4));
    expect(timedOut.state.status).toBe("finished");
    expect(timedOut.state.finishReason).toBe("time");
    expect(timedOut.events.some((event) => event.type === "finish")).toBe(true);
    expect(resultOfTraco(timedOut.state)).toEqual({
      score: 600,
      rooms: 3,
      mistakes: 0,
      durationMs: TRACO_DURATION_MS,
    });

    const manual = finishTraco(state, NOW + 4_000);
    expect(manual.state.finishReason).toBe("manual");
    expect(manual.state.flying).toBe(false);
    expect(resultOfTraco(manual.state)).toEqual({
      score: 600,
      rooms: 3,
      mistakes: 0,
      durationMs: 4_000,
    });
    expect(finishTraco(manual.state, NOW + 5_000).state).toBe(manual.state);
    expect(TRACO_MAX_SCORE).toBeGreaterThanOrEqual(10_000);
  });

  it("gera salas determinísticas pela seed, com obstáculos longe do início e da cesta", () => {
    const first = createTracoRng(11);
    const second = createTracoRng(11);
    for (let room = 1; room <= 5; room++) {
      const a = generateTracoRoom(first, room);
      const b = generateTracoRoom(second, room);
      expect(a).toEqual(b);
      if (room === 1) {
        expect(a.obstacles).toEqual([]);
        expect(a.cupX).toBe(0.78);
      }
      expect(a.cupX).toBeGreaterThan(0.2);
      expect(a.cupX).toBeLessThan(0.9);
      expect(Math.hypot(a.cupX - a.startX, a.cupY - a.startY)).toBeGreaterThan(0.4);
      for (const block of a.obstacles) {
        const distStart = Math.hypot(
          a.startX - Math.min(Math.max(a.startX, block.x), block.x + block.w),
          a.startY - Math.min(Math.max(a.startY, block.y), block.y + block.h),
        );
        const distCup = Math.hypot(
          a.cupX - Math.min(Math.max(a.cupX, block.x), block.x + block.w),
          a.cupY - Math.min(Math.max(a.cupY, block.y), block.y + block.h),
        );
        expect(distStart).toBeGreaterThan(0.1);
        expect(distCup).toBeGreaterThan(TRACO_CUP_RADIUS + 0.1);
      }
    }
  });

  it("um quadro de 250 ms avança a bola igual a passos de 10 ms (independente de FPS)", () => {
    const rng = createTracoRng(7);
    const launched = launchTraco(drawRamp(startTraco(NOW, rng)), NOW).state;
    const big = tickTraco(launched, NOW + 250, rng);
    let small = launched;
    for (let passo = 1; passo <= 25; passo += 1) {
      small = tickTraco(small, NOW + passo * 10, rng).state;
    }
    expect(big.state.ballX).toBeCloseTo(small.ballX, 2);
    expect(big.state.ballY).toBeCloseTo(small.ballY, 2);
    expect(big.state.flying).toBe(true);
  });
});
