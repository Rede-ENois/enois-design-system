import { describe, expect, it } from "vitest";

import type { DesviaEntity } from "../../types/domain/games/desvia-entity.js";
import type { DesviaState } from "../../types/domain/games/desvia-state.js";

import {
  DESVIA_FIRST_METEOR_MS,
  DESVIA_FIRST_STAR_MS,
  DESVIA_HIT_INVULNERABLE_MS,
  DESVIA_MAX_MISTAKES,
  DESVIA_MAX_SCORE,
  DESVIA_NEAR_MISS_POINTS,
  DESVIA_ROUTE_MS,
  DESVIA_SHIP_MARGIN,
  DESVIA_SHIP_SPEED,
  DESVIA_SHIP_Y,
  DESVIA_STAR_POINTS,
  createDesviaRng,
  desviaMeteorIntervalMs,
  desviaMeteorSpeed,
  desviaStarSpeed,
  finishDesvia,
  idleDesvia,
  pointDesvia,
  resultOfDesvia,
  startDesvia,
  steerDesvia,
  tickDesvia,
} from "./desvia.js";

const NOW = 1_000_000;

function entity(overrides: Partial<DesviaEntity> = {}): DesviaEntity {
  return {
    id: 90,
    kind: "meteor",
    x: 0.5,
    y: 0.83,
    speed: 0.2,
    fast: false,
    resolved: false,
    spawnedAt: NOW,
    ...overrides,
  };
}

function crossing(state: DesviaState, list: DesviaEntity[], lastTickAt: number): DesviaState {
  return { ...state, entities: list, lastTickAt, invulnerableUntil: 0 };
}

describe("motor do Desvia", () => {
  it("começa parado, com a nave no centro e agenda o primeiro meteoro e a primeira estrela", () => {
    const idle = idleDesvia();
    expect(idle.status).toBe("idle");
    expect(idle.shipX).toBe(0.5);
    expect(resultOfDesvia(idle)).toEqual({
      score: 0,
      stars: 0,
      nearMisses: 0,
      mistakes: 0,
      durationMs: 0,
    });

    const started = startDesvia(NOW, createDesviaRng(7));
    expect(started.status).toBe("playing");
    expect(started.shipX).toBe(0.5);
    expect(started.steer).toBe(0);
    expect(started.score).toBe(0);
    expect(started.mistakes).toBe(0);
    expect(started.nextMeteorAt).toBe(NOW + DESVIA_FIRST_METEOR_MS);
    expect(started.nextStarAt).toBe(NOW + DESVIA_FIRST_STAR_MS);
    expect(started.entities).toEqual([]);
  });

  it("gera meteoros e estrelas determinísticos pela seed, com variação de posição e velocidade", () => {
    const run = (seed: number) => {
      const rng = createDesviaRng(seed);
      const started = startDesvia(NOW, rng);
      const first = tickDesvia(started, NOW + DESVIA_FIRST_METEOR_MS, rng);
      const second = tickDesvia(first.state, NOW + DESVIA_FIRST_STAR_MS, rng);
      return second.state;
    };
    const a = run(42);
    const b = run(42);
    const c = run(43);
    expect(a.entities).toEqual(b.entities);
    expect(a.nextMeteorAt).toBe(b.nextMeteorAt);
    expect(a.entities).toHaveLength(2);
    const meteor = a.entities.find((item) => item.kind === "meteor")!;
    const star = a.entities.find((item) => item.kind === "star")!;
    expect(meteor.x).toBeGreaterThanOrEqual(0.09);
    expect(meteor.x).toBeLessThanOrEqual(0.91);
    expect(meteor.y).toBeLessThan(0);
    expect(meteor.speed).toBeGreaterThan(0.2);
    expect(meteor.fast).toBe(false);
    expect(star.x).toBeGreaterThanOrEqual(0.12);
    expect(star.x).toBeLessThanOrEqual(0.88);
    expect(star.speed).toBeGreaterThan(0.15);
    expect(a.entities.map((item) => item.x)).not.toEqual(c.entities.map((item) => item.x));
  });

  it("anda com o teclado em ritmo constante, limita o quadro a 120 ms e respeita as bordas", () => {
    const rng = createDesviaRng(3);
    const started = startDesvia(NOW, rng);
    const left = steerDesvia(started, -1);
    expect(left.steer).toBe(-1);
    const moved = tickDesvia(left, NOW + 100, rng);
    expect(moved.state.shipX).toBeCloseTo(0.5 - DESVIA_SHIP_SPEED * 0.1, 10);
    expect(moved.state.shipX).toBeLessThan(0.5);

    const huge = tickDesvia(moved.state, NOW + 1_500, rng);
    expect(huge.state.shipX).toBe(DESVIA_SHIP_MARGIN);

    let held = steerDesvia(started, 1);
    let heldNow = NOW;
    for (let step = 0; step < 12; step += 1) {
      heldNow += 120;
      held = tickDesvia(held, heldNow, rng).state;
    }
    expect(held.shipX).toBe(1 - DESVIA_SHIP_MARGIN);
    const stopped = tickDesvia(started, NOW + 100, rng);
    expect(stopped.state.shipX).toBeCloseTo(0.5, 10);
  });

  it("aponta a nave pelo dedo/mouse com limite nas bordas e ignora fora de partida", () => {
    const idle = idleDesvia();
    expect(pointDesvia(idle, 0.2)).toBe(idle);
    const rng = createDesviaRng(5);
    const started = startDesvia(NOW, rng);
    expect(pointDesvia(started, 0.25).shipX).toBe(0.25);
    expect(pointDesvia(started, 0.25).steer).toBe(0);
    expect(pointDesvia(started, -3).shipX).toBe(DESVIA_SHIP_MARGIN);
    expect(pointDesvia(started, 3).shipX).toBe(1 - DESVIA_SHIP_MARGIN);
    const moved = steerDesvia(started, 1);
    expect(pointDesvia(moved, 0.6).steer).toBe(0);
    expect(steerDesvia(started, 1).steer).toBe(1);
  });

  it("pega estrela que cruza na faixa da nave e soma pontos com a distância", () => {
    const rng = createDesviaRng(9);
    const base = startDesvia(NOW, rng);
    const star = entity({ kind: "star", x: 0.5, y: 0.83, speed: 0.2 });
    const hit = tickDesvia(crossing(base, [star], NOW), NOW + 100, rng);
    expect(hit.events).toEqual([
      { type: "collect", points: DESVIA_STAR_POINTS, x: 0.5, y: DESVIA_SHIP_Y },
    ]);
    expect(hit.state.stars).toBe(1);
    expect(hit.state.bonusScore).toBe(DESVIA_STAR_POINTS);
    expect(hit.state.score).toBe(1 + DESVIA_STAR_POINTS);
    expect(hit.state.entities).toEqual([]);

    const farStar = entity({ kind: "star", x: 0.9, y: 0.83, speed: 0.2 });
    const missed = tickDesvia(crossing(base, [farStar], NOW), NOW + 100, rng);
    expect(missed.events).toEqual([]);
    expect(missed.state.stars).toBe(0);
    expect(missed.state.entities[0]?.resolved).toBe(true);
  });

  it("dá bônus de rasante para meteoro próximo sem bater e ignora o distante", () => {
    const rng = createDesviaRng(11);
    const base = startDesvia(NOW, rng);
    const near = entity({ x: 0.5 + 0.15, speed: 0.2 });
    const grazed = tickDesvia(crossing(base, [near], NOW), NOW + 100, rng);
    expect(grazed.events).toEqual([
      { type: "nearMiss", points: DESVIA_NEAR_MISS_POINTS, x: 0.65, y: DESVIA_SHIP_Y },
    ]);
    expect(grazed.state.nearMisses).toBe(1);
    expect(grazed.state.mistakes).toBe(0);
    expect(grazed.state.score).toBe(1 + DESVIA_NEAR_MISS_POINTS);
    expect(grazed.state.entities[0]?.resolved).toBe(true);

    const far = entity({ x: 0.95, speed: 0.2 });
    const passed = tickDesvia(crossing(base, [far], NOW), NOW + 100, rng);
    expect(passed.events).toEqual([]);
    expect(passed.state.nearMisses).toBe(0);
    expect(passed.state.score).toBe(1);
  });

  it("bate uma vez, fica invulnerável por 1,1 s e encerra na terceira batida", () => {
    const rng = createDesviaRng(13);
    const base = startDesvia(NOW, rng);
    const first = tickDesvia(crossing(base, [entity()], NOW), NOW + 100, rng);
    expect(first.events).toEqual([{ type: "hit", mistakes: 1, x: 0.5, y: DESVIA_SHIP_Y }]);
    expect(first.state.mistakes).toBe(1);
    expect(first.state.status).toBe("playing");
    expect(first.state.invulnerableUntil).toBe(NOW + 100 + DESVIA_HIT_INVULNERABLE_MS);
    expect(first.state.entities).toEqual([]);

    const shielded = tickDesvia(
      { ...first.state, entities: [entity({ id: 2 })], lastTickAt: NOW + 100 },
      NOW + 300,
      rng,
    );
    expect(shielded.events).toEqual([]);
    expect(shielded.state.mistakes).toBe(1);
    expect(shielded.state.entities[0]?.resolved).toBe(true);

    const second = tickDesvia(
      {
        ...first.state,
        entities: [entity({ id: 3 })],
        lastTickAt: NOW + 1_200,
        invulnerableUntil: 0,
      },
      NOW + 1_300,
      rng,
    );
    expect(second.state.mistakes).toBe(2);

    const third = tickDesvia(
      {
        ...second.state,
        entities: [entity({ id: 4 })],
        lastTickAt: NOW + 2_400,
        invulnerableUntil: 0,
      },
      NOW + 2_500,
      rng,
    );
    expect(third.state.mistakes).toBe(DESVIA_MAX_MISTAKES);
    expect(third.state.status).toBe("finished");
    expect(third.state.finishReason).toBe("mistakes");
    expect(third.state.finishedAt).toBe(NOW + 2_500);
    expect(third.events.map((event) => event.type)).toEqual(["hit", "finish"]);
    expect(resultOfDesvia(third.state)).toMatchObject({ mistakes: 3, durationMs: 2_500 });
  });

  it("fecha a rota em 45 s sozinho, limita o placar e não avança depois de encerrado", () => {
    const rng = createDesviaRng(17);
    const started = startDesvia(NOW, rng);
    const end = tickDesvia(started, NOW + DESVIA_ROUTE_MS, rng);
    expect(end.events.map((event) => event.type)).toContain("finish");
    expect(end.state.status).toBe("finished");
    expect(end.state.finishReason).toBe("route");
    expect(end.state.finishedAt).toBe(NOW + DESVIA_ROUTE_MS);
    expect(end.state.score).toBe(45 * 16);
    expect(resultOfDesvia(end.state).durationMs).toBe(DESVIA_ROUTE_MS);

    const after = tickDesvia(end.state, NOW + DESVIA_ROUTE_MS + 5_000, rng);
    expect(after.state).toBe(end.state);
    expect(after.events).toEqual([]);

    const capped = tickDesvia(
      {
        ...startDesvia(NOW, rng),
        bonusScore: DESVIA_MAX_SCORE - 10,
        lastTickAt: NOW,
        entities: [entity({ kind: "star", x: 0.5 })],
      },
      NOW + 100,
      rng,
    );
    expect(capped.state.score).toBe(DESVIA_MAX_SCORE);
  });

  it("encerrar no botão guarda pontos e duração reais e é idempotente", () => {
    const rng = createDesviaRng(19);
    const started = startDesvia(NOW, rng);
    const finished = finishDesvia(started, NOW + 5_000);
    expect(finished.state.status).toBe("finished");
    expect(finished.state.finishReason).toBe("manual");
    expect(finished.state.score).toBe(5 * 16);
    expect(finished.events).toEqual([{ type: "finish" }]);
    expect(resultOfDesvia(finished.state).durationMs).toBe(5_000);
    const again = finishDesvia(finished.state, NOW + 9_000);
    expect(again.state).toBe(finished.state);
    expect(again.events).toEqual([]);
  });

  it("aperta o ritmo com o tempo dentro de tetos justos", () => {
    expect(desviaMeteorIntervalMs(0)).toBe(920);
    expect(desviaMeteorIntervalMs(45_000)).toBeLessThan(desviaMeteorIntervalMs(0));
    expect(desviaMeteorIntervalMs(600_000)).toBeGreaterThanOrEqual(430);
    expect(desviaMeteorSpeed(0)).toBeCloseTo(0.3, 5);
    expect(desviaMeteorSpeed(45_000)).toBeLessThanOrEqual(0.62);
    expect(desviaMeteorSpeed(600_000)).toBe(0.62);
    expect(desviaStarSpeed(0)).toBeCloseTo(0.2, 5);
    expect(desviaStarSpeed(600_000)).toBeLessThanOrEqual(0.34);
  });
});
