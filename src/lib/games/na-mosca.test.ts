import { describe, expect, it } from "vitest";

import type { NaMoscaRng } from "../../types/domain/games/na-mosca-rng.js";

import {
  NA_MOSCA_MAX_SCORE,
  accuracyOfNaMosca,
  createNaMoscaRng,
  finishNaMosca,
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

  it("começa sem tempo limite e sem vidas: só encerra quando a pessoa manda", () => {
    const rng = createNaMoscaRng(7);
    const state = startNaMosca(NOW, rng);
    expect(state.status).toBe("playing");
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
    expect("lives" in state).toBe(false);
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

    const second = swatNaMosca(hit.state, hit.state.fly!.x, hit.state.fly!.y, NOW + 200, rng);
    expect(second.state.combo).toBe(2);
    expect(second.state.bestCombo).toBe(2);
    expect(second.state.score).toBeGreaterThan(hit.state.score + 100);
  });

  it("clique fora zera o combo e conta erro de mira, sem encerrar", () => {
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
    expect(miss.state.fly!.id).toBe(fly.id);
    expect(miss.state.status).toBe("playing");
    expect(accuracyOfNaMosca(miss.state)).toBe(50);
  });

  it("mosca que escapa zera o combo mas a partida continua para sempre", () => {
    const rng = createNaMoscaRng(13);
    let state = startNaMosca(NOW, rng);
    state = swatNaMosca(state, state.fly!.x, state.fly!.y, NOW + 40, rng).state;
    expect(state.combo).toBe(1);
    for (let escape = 0; escape < 5; escape += 1) {
      const flyId = state.fly!.id;
      const flight = state.fly!;
      const escaped = tickNaMosca(state, flight.expiresAt + 1, rng);
      expect(escaped.events.map((event) => event.type)).toEqual(["escape"]);
      expect(escaped.state.status).toBe("playing");
      expect(escaped.state.combo).toBe(0);
      expect(escaped.state.escaped).toBe(escape + 1);
      expect(escaped.state.fly!.id).not.toBe(flyId);
      state = escaped.state;
    }
    expect(resultOfNaMosca(state).durationMs).toBe(0);
  });

  it("encerrar manualmente congela o placar e devolve a duração real", () => {
    const rng = createNaMoscaRng(14);
    let state = startNaMosca(NOW, rng);
    state = swatNaMosca(state, state.fly!.x, state.fly!.y, NOW + 200, rng).state;
    const finish = finishNaMosca(state, NOW + 12_345);
    expect(finish.events).toEqual([{ type: "finish" }]);
    expect(finish.state.status).toBe("finished");
    expect(finish.state.fly).toBeNull();
    expect(finish.state.finishedAt).toBe(NOW + 12_345);
    expect(resultOfNaMosca(finish.state)).toMatchObject({ hits: 1, durationMs: 12_345 });
    expect(swatNaMosca(finish.state, 0.5, 0.5, NOW + 13_000, rng).events).toEqual([]);
    expect(finishNaMosca(finish.state, NOW + 20_000).state).toBe(finish.state);
    expect(resultOfNaMosca(idleNaMosca()).durationMs).toBe(0);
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

  it("vespa tira pontos e zera o combo, mas não encerra a partida", () => {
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
    expect(sting.state.status).toBe("playing");
    expect(sting.state.hits).toBe(2);
    expect(sting.state.fly!.id).not.toBe(wasp.id);

    const empty = { ...withWasp, score: 40 };
    const cheap = swatNaMosca(empty, wasp.x, wasp.y, NOW + 90, rng);
    expect(cheap.state.score).toBe(0);
    expect(cheap.state.status).toBe("playing");
  });

  it("depois de 8s podem nascer vespas e moscas de ouro, nunca duas vespas seguidas", () => {
    const base = startNaMosca(NOW, createNaMoscaRng(2));
    const atTenSeconds = { ...base, startedAt: NOW - 10_000, lastSpawnX: 0.5, lastSpawnY: 0.5 };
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

    const early = { ...base, startedAt: NOW - 4_000, lastSpawnX: 0.5, lastSpawnY: 0.5 };
    const earlyHit = swatNaMosca(
      early,
      early.fly!.x,
      early.fly!.y,
      NOW,
      queueRng([0.02, 0.2, 0.2, 1, 0.5]),
    );
    expect(earlyHit.state.fly!.kind).toBe("fly");
  });

  it("a dificuldade sobe com o tempo: moscas bem mais rápidas, menores e com menos tempo", () => {
    const rng = createNaMoscaRng(15);
    const start = startNaMosca(NOW, rng);
    const first = start.fly!;
    const firstSpeed = Math.hypot(first.vx, first.vy);
    expect(firstSpeed).toBeGreaterThan(0.23);
    const firstTtl = first.expiresAt - first.bornAt;

    const old = { ...start, startedAt: NOW - 60_000, lastTickAt: NOW - 60_000 };
    const forcedEscape = { ...old, fly: { ...first, expiresAt: NOW - 1 } };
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
    for (let i = 0; i < 2; i += 1) {
      state = swatNaMosca(state, state.fly!.x, state.fly!.y, NOW + 100 + i * 100, rng).state;
    }
    const finish = finishNaMosca(state, NOW + 500);
    expect(finish.state.status).toBe("finished");
    expect(resultOfNaMosca(finish.state)).toMatchObject({
      hits: 2,
      misses: 0,
      escaped: 0,
      stings: 0,
      bestCombo: 2,
      durationMs: 500,
    });
    expect(accuracyOfNaMosca({ hits: 0, misses: 0 })).toBe(0);
  });

  it("um quadro de 200 ms move a mosca igual a passos de 10 ms (independente de FPS)", () => {
    const rngBig = createNaMoscaRng(11);
    const big = tickNaMosca(startNaMosca(NOW, rngBig), NOW + 200, rngBig);
    const rngSmall = createNaMoscaRng(11);
    let small = startNaMosca(NOW, rngSmall);
    for (let passo = 1; passo <= 20; passo += 1) {
      small = tickNaMosca(small, NOW + passo * 10, rngSmall).state;
    }
    expect(big.state.fly!.x).toBeCloseTo(small.fly!.x, 8);
    expect(big.state.fly!.y).toBeCloseTo(small.fly!.y, 8);
    expect(big.state.fly).toMatchObject({ kind: small.fly!.kind, id: small.fly!.id });
  });
});
