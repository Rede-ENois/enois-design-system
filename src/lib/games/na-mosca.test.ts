import { describe, expect, it } from "vitest";

import type { NaMoscaRng } from "../../types/domain/games/na-mosca-rng.js";

import {
  NA_MOSCA_MAX_SCORE,
  NA_MOSCA_START_LIVES,
  accuracyOfNaMosca,
  createNaMoscaRng,
  idleNaMosca,
  resultOfNaMosca,
  startNaMosca,
  swatNaMosca,
  tickNaMosca,
} from "./na-mosca.js";

function queueRng(values: number[]): NaMoscaRng {
  let index = 0;
  return () => values[index++] ?? 0.5;
}

describe("motor do Na Mosca", () => {
  const NOW = 1_000_000;

  it("começa com três vidas, mosca comum dentro da arena e sem tempo limite", () => {
    const rng = createNaMoscaRng(7);
    const state = startNaMosca(NOW, rng);
    expect(state.status).toBe("playing");
    expect(state.lives).toBe(NA_MOSCA_START_LIVES);
    expect(state.finishedAt).toBe(0);
    const fly = state.fly!;
    expect(fly.kind).toBe("fly");
    expect(fly.radius).toBeGreaterThan(0.05);
    expect(fly.x).toBeGreaterThanOrEqual(fly.radius + 0.045);
    expect(fly.x).toBeLessThanOrEqual(1 - fly.radius - 0.045);
    expect(fly.expiresAt - fly.bornAt).toBeLessThanOrEqual(1500);

    const later = tickNaMosca(state, NOW + 20_000, rng);
    expect(later.state.status).toBe("playing");
    expect(later.state.fly).not.toBeNull();
    expect(resultOfNaMosca(later.state).durationMs).toBe(0);
  });

  it("a mosca se move e quica dentro da arena", () => {
    const rng = createNaMoscaRng(11);
    let state = startNaMosca(NOW, rng);
    const start = state.fly!;
    const moved = tickNaMosca(state, NOW + 100, rng);
    expect(moved.state.fly!.x === start.x && moved.state.fly!.y === start.y).toBe(false);
    state = moved.state;
    for (let i = 1; i <= 40; i += 1) {
      state = tickNaMosca(state, NOW + 100 + i * 100, rng).state;
      const fly = state.fly!;
      expect(fly.x).toBeGreaterThanOrEqual(fly.radius + 0.01);
      expect(fly.x).toBeLessThanOrEqual(1 - fly.radius - 0.01);
      expect(fly.y).toBeGreaterThanOrEqual(fly.radius + 0.01);
      expect(fly.y).toBeLessThanOrEqual(1 - fly.radius - 0.01);
    }
  });

  it("acertar soma pontos, aumenta o combo e troca a mosca", () => {
    const rng = createNaMoscaRng(21);
    const state = startNaMosca(NOW, rng);
    const fly = state.fly!;
    const hit = swatNaMosca(state, fly.x, fly.y, NOW + 120, rng);
    expect(hit.events).toHaveLength(1);
    expect(hit.events[0]).toMatchObject({ type: "hit", kind: "fly", combo: 1 });
    expect(hit.state.score).toBeGreaterThan(100);
    expect(hit.state.score).toBeLessThanOrEqual(150);
    expect(hit.state.hits).toBe(1);
    expect(hit.state.combo).toBe(1);
    expect(hit.state.fly!.id).not.toBe(fly.id);
    expect(hit.state.lastSpawnX).toBe(hit.state.fly!.x);

    const second = swatNaMosca(hit.state, hit.state.fly!.x, hit.state.fly!.y, NOW + 200, rng);
    expect(second.state.combo).toBe(2);
    expect(second.state.bestCombo).toBe(2);
    expect(second.state.score).toBeGreaterThan(hit.state.score + 100);
  });

  it("clique fora zera o combo, conta erro de mira e não tira vida", () => {
    const rng = createNaMoscaRng(5);
    let state = startNaMosca(NOW, rng);
    const first = state.fly!;
    state = swatNaMosca(state, first.x, first.y, NOW + 50, rng).state;
    const fly = state.fly!;
    const outside = fly.x > 0.5 ? 0.01 : 0.99;
    const miss = swatNaMosca(state, outside, 0.99, NOW + 80, rng);
    expect(miss.events).toContainEqual({ type: "miss", x: outside, y: 0.99 });
    expect(miss.state.combo).toBe(0);
    expect(miss.state.misses).toBe(1);
    expect(miss.state.hits).toBe(1);
    expect(miss.state.lives).toBe(NA_MOSCA_START_LIVES);
    expect(miss.state.fly!.id).toBe(fly.id);
    expect(accuracyOfNaMosca(miss.state)).toBe(50);
  });

  it("mosca que escapa custa uma vida; a terceira fuga encerra com duração real", () => {
    const rng = createNaMoscaRng(13);
    let state = startNaMosca(NOW, rng);
    const first = state.fly!;
    state = swatNaMosca(state, first.x, first.y, NOW + 40, rng).state;
    expect(state.combo).toBe(1);

    const escape1 = tickNaMosca(state, state.fly!.expiresAt + 1, rng);
    expect(escape1.events).toEqual([
      { type: "escape", kind: state.fly!.kind, x: expect.any(Number), y: expect.any(Number) },
    ]);
    expect(escape1.state.lives).toBe(2);
    expect(escape1.state.combo).toBe(0);
    expect(escape1.state.escaped).toBe(1);
    expect(escape1.state.fly!.id).not.toBe(state.fly!.id);

    const escape2 = tickNaMosca(escape1.state, escape1.state.fly!.expiresAt + 1, rng);
    expect(escape2.state.lives).toBe(1);
    expect(escape2.state.status).toBe("playing");

    const lastAt = escape2.state.fly!.expiresAt + 1;
    const escape3 = tickNaMosca(escape2.state, lastAt, rng);
    expect(escape3.state.lives).toBe(0);
    expect(escape3.state.status).toBe("finished");
    expect(escape3.state.fly).toBeNull();
    expect(escape3.state.finishedAt).toBe(lastAt);
    expect(escape3.events.map((event) => event.type)).toEqual(["escape", "finish"]);
    expect(resultOfNaMosca(escape3.state)).toMatchObject({
      hits: 1,
      escaped: 3,
      durationMs: lastAt - NOW,
    });
    expect(swatNaMosca(escape3.state, 0.5, 0.5, lastAt + 10, rng).events).toEqual([]);
  });

  it("mosca de ouro vale o triplo", () => {
    const rng = createNaMoscaRng(4);
    const state = startNaMosca(NOW, rng);
    const gold = { ...state.fly!, kind: "gold" as const };
    const withGold = { ...state, fly: gold };
    const hit = swatNaMosca(withGold, gold.x, gold.y, NOW + 50, rng);
    expect(hit.events[0]).toMatchObject({ type: "hit", kind: "gold", combo: 1 });
    const normal = swatNaMosca(state, state.fly!.x, state.fly!.y, NOW + 50, rng);
    const normalHit = normal.events[0];
    const goldHit = hit.events[0];
    expect(normalHit.type).toBe("hit");
    expect(goldHit.type).toBe("hit");
    if (normalHit.type === "hit" && goldHit.type === "hit") {
      expect(goldHit.points).toBe(normalHit.points * 3);
    }
  });

  it("vespa tira pontos e uma vida; com a última vida encerra o jogo", () => {
    const rng = createNaMoscaRng(9);
    let state = startNaMosca(NOW, rng);
    state = swatNaMosca(state, state.fly!.x, state.fly!.y, NOW + 30, rng).state;
    state = swatNaMosca(state, state.fly!.x, state.fly!.y, NOW + 60, rng).state;
    expect(state.score).toBeGreaterThan(200);
    const wasp = { ...state.fly!, kind: "wasp" as const };
    const withWasp = { ...state, fly: wasp };
    const sting = swatNaMosca(withWasp, wasp.x, wasp.y, NOW + 90, rng);
    expect(sting.events[0]).toMatchObject({ type: "sting", points: 100 });
    expect(sting.state.score).toBe(state.score - 100);
    expect(sting.state.combo).toBe(0);
    expect(sting.state.stings).toBe(1);
    expect(sting.state.lives).toBe(2);
    expect(sting.state.hits).toBe(2);
    expect(sting.state.status).toBe("playing");

    const lastLife = { ...withWasp, lives: 1 };
    const fatal = swatNaMosca(lastLife, wasp.x, wasp.y, NOW + 120, rng);
    expect(fatal.events.map((event) => event.type)).toEqual(["sting", "finish"]);
    expect(fatal.state.status).toBe("finished");
    expect(fatal.state.lives).toBe(0);
    expect(fatal.state.fly).toBeNull();
    expect(fatal.state.finishedAt).toBe(NOW + 120);

    const empty = { ...withWasp, score: 40 };
    const cheap = swatNaMosca(empty, wasp.x, wasp.y, NOW + 90, rng);
    expect(cheap.state.score).toBe(0);
  });

  it("depois de 8s podem nascer vespas e moscas de ouro, nunca duas vespas seguidas", () => {
    const base = startNaMosca(NOW, createNaMoscaRng(2));
    const atTenSeconds = {
      ...base,
      startedAt: NOW - 10_000,
      lastSpawnX: 0.5,
      lastSpawnY: 0.5,
    };
    const first = atTenSeconds.fly!;

    const waspHit = swatNaMosca(
      atTenSeconds,
      first.x,
      first.y,
      NOW,
      queueRng([0.02, 0.2, 0.2, 1, 0.5]),
    );
    expect(waspHit.state.fly!.kind).toBe("wasp");

    const waspFly = { ...waspHit.state.fly!, kind: "wasp" as const };
    const afterWasp = { ...waspHit.state, fly: waspFly };
    const nextHit = swatNaMosca(
      afterWasp,
      waspFly.x,
      waspFly.y,
      NOW + 30,
      queueRng([0.02, 0.2, 0.2, 1, 0.5]),
    );
    expect(nextHit.state.fly!.kind).not.toBe("wasp");

    const goldHit = swatNaMosca(
      atTenSeconds,
      first.x,
      first.y,
      NOW,
      queueRng([0.95, 0.2, 0.2, 1, 0.5]),
    );
    expect(goldHit.state.fly!.kind).toBe("gold");

    const early = {
      ...base,
      startedAt: NOW - 4_000,
      lastSpawnX: 0.5,
      lastSpawnY: 0.5,
    };
    const earlyHit = swatNaMosca(
      early,
      early.fly!.x,
      early.fly!.y,
      NOW,
      queueRng([0.02, 0.2, 0.2, 1, 0.5]),
    );
    expect(earlyHit.state.fly!.kind).toBe("fly");
  });

  it("a dificuldade sobe com o tempo: moscas mais rápidas, menores e com menos tempo", () => {
    const rng = createNaMoscaRng(15);
    const start = startNaMosca(NOW, rng);
    const first = start.fly!;
    const firstSpeed = Math.hypot(first.vx, first.vy);
    const firstTtl = first.expiresAt - first.bornAt;

    const old = { ...start, startedAt: NOW - 60_000, lastTickAt: NOW - 60_000 };
    const forcedEscape = {
      ...old,
      fly: { ...first, expiresAt: NOW - 1 },
    };
    const later = tickNaMosca(forcedEscape, NOW, rng);
    const late = later.state.fly!;
    expect(Math.hypot(late.vx, late.vy)).toBeGreaterThan(firstSpeed * 1.8);
    expect(late.radius).toBeLessThan(first.radius);
    expect(late.expiresAt - late.bornAt).toBeLessThan(firstTtl);

    const a = startNaMosca(NOW, createNaMoscaRng(20)).fly!;
    const b = startNaMosca(NOW, createNaMoscaRng(21)).fly!;
    expect([a.x, a.y]).not.toEqual([b.x, b.y]);
  });

  it("o placar nunca passa do teto de 50.000", () => {
    const rng = createNaMoscaRng(17);
    let state = { ...startNaMosca(NOW, rng), score: NA_MOSCA_MAX_SCORE - 10 };
    state = swatNaMosca(state, state.fly!.x, state.fly!.y, NOW + 20, rng).state;
    expect(state.score).toBe(NA_MOSCA_MAX_SCORE);
  });

  it("estado idle e fim de jogo ignoram patadas; resultado preserva contadores", () => {
    const rng = createNaMoscaRng(1);
    const idle = idleNaMosca();
    expect(swatNaMosca(idle, 0.5, 0.5, NOW, rng).state.score).toBe(0);
    expect(resultOfNaMosca(idle).durationMs).toBe(0);
    expect(tickNaMosca(idle, NOW, rng).state).toBe(idle);

    let state = startNaMosca(NOW, rng);
    for (let i = 0; i < 3; i += 1) {
      state = swatNaMosca(state, state.fly!.x, state.fly!.y, NOW + 100 + i * 100, rng).state;
    }
    const finish = swatNaMosca(
      { ...state, lives: 1, fly: { ...state.fly!, kind: "wasp" } },
      state.fly!.x,
      state.fly!.y,
      NOW + 500,
      rng,
    );
    expect(finish.state.status).toBe("finished");
    expect(resultOfNaMosca(finish.state)).toMatchObject({
      hits: 3,
      misses: 0,
      escaped: 0,
      stings: 1,
      bestCombo: 3,
      durationMs: 500,
    });
    expect(accuracyOfNaMosca({ hits: 0, misses: 0 })).toBe(0);
  });
});
