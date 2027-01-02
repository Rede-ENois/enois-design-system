import { describe, expect, it } from "vitest";

import type { CestaState } from "../../types/domain/games/cesta-state.js";

import {
  CESTA_BALL_RADIUS,
  CESTA_BALL_START_X,
  CESTA_BALL_START_Y,
  CESTA_BASKET_POINTS,
  CESTA_DURATION_MS,
  CESTA_HOOP_BASE_X,
  CESTA_HOOP_Y,
  CESTA_MAX_MISTAKES,
  CESTA_RIM_HALF,
  CESTA_RIM_RADIUS,
  CESTA_SWISH_BONUS,
  cestaHoopX,
  cestaTrajectory,
  createCestaRng,
  finishCesta,
  idleCesta,
  resultOfCesta,
  setAimCesta,
  shootCesta,
  startCesta,
  tickCesta,
} from "./cesta.js";

const NOW = 1_000;

function flyingState(overrides: Partial<CestaState> = {}): CestaState {
  return {
    ...idleCesta(),
    status: "playing",
    startedAt: NOW,
    lastTickAt: NOW,
    flying: true,
    ...overrides,
  };
}

describe("motor do Cesta", () => {
  it("começa parado com a bola no início, mira padrão e placar zerado", () => {
    const idle = idleCesta();
    expect(idle.status).toBe("idle");
    expect(idle.ballX).toBe(CESTA_BALL_START_X);
    expect(idle.ballY).toBe(CESTA_BALL_START_Y);
    expect(idle.aimPower).toBeGreaterThan(0.2);
    expect(resultOfCesta(idle)).toEqual({
      score: 0,
      baskets: 0,
      swishes: 0,
      mistakes: 0,
      durationMs: 0,
    });
    expect(shootCesta(idle, NOW).state).toBe(idle);
    expect(tickCesta(idle, NOW + 16).state).toBe(idle);
    expect(finishCesta(idle, NOW).state).toBe(idle);
  });

  it("a cesta desliza suavemente entre 0,79 e 0,85 em torno de 0,82", () => {
    expect(cestaHoopX(0)).toBeCloseTo(CESTA_HOOP_BASE_X, 5);
    expect(cestaHoopX(1_100 * (Math.PI / 2))).toBeCloseTo(CESTA_HOOP_BASE_X + 0.03, 5);
    expect(cestaHoopX(1_100 * Math.PI)).toBeCloseTo(CESTA_HOOP_BASE_X, 5);
    let min = Infinity;
    let max = -Infinity;
    for (let ms = 0; ms <= 12_000; ms += 250) {
      const x = cestaHoopX(ms);
      min = Math.min(min, x);
      max = Math.max(max, x);
    }
    expect(min).toBeGreaterThanOrEqual(CESTA_HOOP_BASE_X - 0.0301);
    expect(max).toBeLessThanOrEqual(CESTA_HOOP_BASE_X + 0.0301);
  });

  it("mira normaliza a direção, limita a força e trava durante o voo", () => {
    const state = startCesta(NOW, createCestaRng(1));
    const aimed = setAimCesta(state, 3, -4, 2);
    expect(aimed.aimX).toBeCloseTo(0.6, 5);
    expect(aimed.aimY).toBeCloseTo(-0.8, 5);
    expect(aimed.aimPower).toBe(1);
    expect(setAimCesta(state, 1, 0, -5).aimPower).toBe(0.1);
    const inFlight = { ...state, flying: true };
    expect(setAimCesta(inFlight, 1, 0, 0.5)).toBe(inFlight);
    expect(setAimCesta(state, 0, 0, 0.5)).toBe(state);
  });

  it("arremesso padrão com a cesta centrada faz cesta limpa valendo 200 e reposiciona a bola", () => {
    const started = startCesta(NOW, createCestaRng(2));
    const shot = shootCesta(started, NOW);
    expect(shot.events).toEqual([{ type: "shoot" }]);
    expect(shot.state.flying).toBe(true);
    expect(shot.state.vx).toBeGreaterThan(0);
    expect(shot.state.vy).toBeLessThan(0);
    // Novo arremesso durante o voo é ignorado.
    expect(shootCesta(shot.state, NOW + 16).state).toBe(shot.state);

    let state = shot.state;
    let basket: { points: number; swish: boolean; x: number; y: number } | null = null;
    for (let ms = 16; ms <= 2_000 && !basket; ms += 16) {
      const result = tickCesta(state, NOW + ms);
      state = result.state;
      const event = result.events.find((item) => item.type === "basket");
      if (event && event.type === "basket") basket = event;
    }
    expect(basket).not.toBeNull();
    expect(basket!.swish).toBe(true);
    expect(basket!.points).toBe(CESTA_BASKET_POINTS + CESTA_SWISH_BONUS);
    expect(state.baskets).toBe(1);
    expect(state.swishes).toBe(1);
    expect(state.score).toBe(200);
    expect(state.mistakes).toBe(0);
    expect(state.flying).toBe(false);
    expect(state.ballX).toBe(CESTA_BALL_START_X);
    expect(state.ballY).toBe(CESTA_BALL_START_Y);
  });

  it("bola tocando o aro/tabela perde o bônus de bola limpa e continua valendo 150", () => {
    const manual = flyingState({
      ballX: CESTA_HOOP_BASE_X,
      ballY: CESTA_HOOP_Y - 0.005,
      vx: 0,
      vy: 0.6,
      rimTouched: true,
    });
    const result = tickCesta(manual, NOW + 16);
    const basket = result.events.find((event) => event.type === "basket");
    expect(basket).toBeDefined();
    expect(basket).toMatchObject({
      type: "basket",
      points: CESTA_BASKET_POINTS,
      swish: false,
      y: CESTA_HOOP_Y,
    });
    expect(result.state.score).toBe(CESTA_BASKET_POINTS);
    expect(result.state.swishes).toBe(0);

    // Colisão real com o aro: a bola quica, marca rimTouched e emite evento rim.
    const rimX = CESTA_HOOP_BASE_X + CESTA_RIM_HALF;
    const rimState = flyingState({
      ballX: rimX,
      ballY: CESTA_HOOP_Y - CESTA_BALL_RADIUS - CESTA_RIM_RADIUS - 0.004,
      vx: 0,
      vy: 0.5,
    });
    const rimTick = tickCesta(rimState, NOW + 16);
    expect(rimTick.events.some((event) => event.type === "rim")).toBe(true);
    expect(rimTick.state.rimTouched).toBe(true);

    // Colisão com a tabela: inverte vx e também tira a bola limpa.
    const boardX = CESTA_HOOP_BASE_X + 0.115;
    const boardState = flyingState({
      ballX: boardX - CESTA_BALL_RADIUS - 0.004,
      ballY: CESTA_HOOP_Y,
      vx: 0.8,
      vy: 0,
    });
    const boardTick = tickCesta(boardState, NOW + 16);
    expect(boardTick.state.rimTouched).toBe(true);
    expect(boardTick.state.vx).toBeLessThan(0);
  });

  it("bola perdida soma erro, volta ao início e a 3ª encerra a partida", () => {
    let state = flyingState({
      ballX: 0.5,
      ballY: 1.035,
      vx: 0,
      vy: 0.5,
    });
    let now = NOW;
    for (let mistake = 1; mistake <= CESTA_MAX_MISTAKES; mistake++) {
      now += 16;
      const result = tickCesta(state, now);
      state = result.state;
      expect(result.events.some((event) => event.type === "miss")).toBe(true);
      expect(state.mistakes).toBe(mistake);
      expect(state.ballX).toBe(CESTA_BALL_START_X);
      expect(state.ballY).toBe(CESTA_BALL_START_Y);
      expect(state.flying).toBe(false);
      if (mistake < CESTA_MAX_MISTAKES) {
        expect(state.status).toBe("playing");
        state = { ...state, ballX: 0.5, ballY: 1.035, vx: 0, vy: 0.5, flying: true };
      }
    }
    expect(state.status).toBe("finished");
    expect(state.finishReason).toBe("mistakes");
    expect(resultOfCesta(state).mistakes).toBe(CESTA_MAX_MISTAKES);
    expect(tickCesta(state, now + 100).state).toBe(state);
  });

  it("encerra sozinho aos 60 s e no botão Encerrar mantém pontos e duração", () => {
    const state = flyingState({
      score: 450,
      baskets: 3,
      swishes: 1,
      mistakes: 1,
      flight: false,
    } as Partial<CestaState>);
    const timedOut = tickCesta(state, NOW + CESTA_DURATION_MS);
    expect(timedOut.state.status).toBe("finished");
    expect(timedOut.state.finishReason).toBe("time");
    expect(timedOut.events.some((event) => event.type === "finish")).toBe(true);
    expect(resultOfCesta(timedOut.state)).toEqual({
      score: 450,
      baskets: 3,
      swishes: 1,
      mistakes: 1,
      durationMs: CESTA_DURATION_MS,
    });

    const manual = finishCesta(state, NOW + 4_000);
    expect(manual.state.finishReason).toBe("manual");
    expect(manual.state.flying).toBe(false);
    expect(resultOfCesta(manual.state).durationMs).toBe(4_000);
    expect(finishCesta(manual.state, NOW + 5_000).state).toBe(manual.state);
  });

  it("prévia da trajetória sobe, desce e termina fora da quadra", () => {
    const points = cestaTrajectory(idleCesta().aimX, idleCesta().aimY, idleCesta().aimPower);
    expect(points.length).toBeGreaterThan(4);
    expect(points.length).toBeLessThanOrEqual(48);
    const lowest = Math.min(...points.map((point) => point.y));
    expect(lowest).toBeLessThan(CESTA_BALL_START_Y);
    expect(points[0]!.y).toBeLessThan(CESTA_BALL_START_Y);
    expect(points[points.length - 1]!.y).toBeGreaterThan(lowest + 0.1);
    const last = points[points.length - 1]!;
    expect(last.x > 1.08 || last.y > 1.05 || last.x < -0.08).toBe(true);
    expect(cestaTrajectory(0, 0, 0.5)).toEqual([]);
  });

  it("um quadro de 250 ms avança a bola igual a passos de 10 ms (independente de FPS)", () => {
    const started = startCesta(NOW, createCestaRng(3));
    const shot = shootCesta(started, NOW).state;
    const big = tickCesta(shot, NOW + 250);
    let small = shot;
    for (let passo = 1; passo <= 25; passo += 1) {
      small = tickCesta(small, NOW + passo * 10).state;
    }
    expect(big.state.ballX).toBeCloseTo(small.ballX, 2);
    expect(big.state.ballY).toBeCloseTo(small.ballY, 2);
    expect(big.state.flying).toBe(true);
  });
});
