import { describe, expect, it } from "vitest";

import {
  NA_MOSCA_DURATION_MS,
  NA_MOSCA_MAX_SCORE,
  accuracyOfNaMosca,
  createNaMoscaRng,
  idleNaMosca,
  resultOfNaMosca,
  startNaMosca,
  swatNaMosca,
  tickNaMosca,
} from "./na-mosca.js";

describe("motor do Na Mosca", () => {
  const NOW = 1_000_000;

  it("começa com uma mosca comum dentro da arena e termina em 20s", () => {
    const rng = createNaMoscaRng(7);
    const state = startNaMosca(NOW, rng);
    expect(state.status).toBe("playing");
    expect(state.endsAt - state.startedAt).toBe(NA_MOSCA_DURATION_MS);
    const fly = state.fly!;
    expect(fly.kind).toBe("fly");
    expect(fly.radius).toBeGreaterThan(0.05);
    expect(fly.x).toBeGreaterThanOrEqual(fly.radius + 0.045);
    expect(fly.x).toBeLessThanOrEqual(1 - fly.radius - 0.045);
    expect(fly.expiresAt).toBeGreaterThan(fly.bornAt);
    expect(fly.expiresAt - fly.bornAt).toBeLessThanOrEqual(1500);

    const ended = tickNaMosca(state, NOW + NA_MOSCA_DURATION_MS, rng);
    expect(ended.state.status).toBe("finished");
    expect(ended.state.fly).toBeNull();
    expect(ended.events).toEqual([{ type: "finish" }]);
    expect(resultOfNaMosca(ended.state).durationMs).toBe(NA_MOSCA_DURATION_MS);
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

  it("clique fora zera o combo, conta erro de mira e mantém a mosca", () => {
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
    expect(accuracyOfNaMosca(miss.state)).toBe(50);
  });

  it("mosca que escapa zera o combo, conta fuga e nasce outra", () => {
    const rng = createNaMoscaRng(13);
    let state = startNaMosca(NOW, rng);
    const first = state.fly!;
    state = swatNaMosca(state, first.x, first.y, NOW + 40, rng).state;
    expect(state.combo).toBe(1);
    const fly = state.fly!;
    const escaped = tickNaMosca(state, fly.expiresAt + 1, rng);
    expect(escaped.events).toEqual([
      { type: "escape", kind: fly.kind, x: expect.any(Number), y: expect.any(Number) },
    ]);
    expect(escaped.state.combo).toBe(0);
    expect(escaped.state.escaped).toBe(1);
    expect(escaped.state.fly!.id).not.toBe(fly.id);
  });

  it("mosca de ouro vale o triplo", () => {
    const rng = createNaMoscaRng(4);
    const state = startNaMosca(NOW, rng);
    const gold = { ...state.fly!, kind: "gold" as const };
    const withGold = { ...state, fly: gold };
    const hit = swatNaMosca(withGold, gold.x, gold.y, NOW + 50, rng);
    expect(hit.events[0]).toMatchObject({ type: "hit", kind: "gold", combo: 1 });
    const normalState = swatNaMosca(state, state.fly!.x, state.fly!.y, NOW + 50, rng);
    const normalHit = normalState.events[0];
    const goldHit = hit.events[0];
    expect(normalHit.type).toBe("hit");
    expect(goldHit.type).toBe("hit");
    if (normalHit.type === "hit" && goldHit.type === "hit") {
      expect(goldHit.points).toBe(normalHit.points * 3);
    }
  });

  it("vespa tira até 100 pontos, zera o combo e conta ferroada", () => {
    const rng = createNaMoscaRng(9);
    let state = startNaMosca(NOW, rng);
    const first = state.fly!;
    state = swatNaMosca(state, first.x, first.y, NOW + 30, rng).state;
    state = swatNaMosca(state, state.fly!.x, state.fly!.y, NOW + 60, rng).state;
    expect(state.score).toBeGreaterThan(200);
    const wasp = { ...state.fly!, kind: "wasp" as const };
    const withWasp = { ...state, fly: wasp };
    const sting = swatNaMosca(withWasp, wasp.x, wasp.y, NOW + 90, rng);
    expect(sting.events[0]).toMatchObject({ type: "sting", points: 100 });
    expect(sting.state.score).toBe(state.score - 100);
    expect(sting.state.combo).toBe(0);
    expect(sting.state.stings).toBe(1);
    expect(sting.state.hits).toBe(2);

    const empty = { ...withWasp, score: 40 };
    const cheapSting = swatNaMosca(empty, wasp.x, wasp.y, NOW + 90, rng);
    expect(cheapSting.state.score).toBe(0);
  });

  it("depois de 5s podem nascer vespas e moscas de ouro, nunca duas vespas seguidas", () => {
    const base = startNaMosca(NOW, createNaMoscaRng(2));
    const atEightSeconds = { ...base, startedAt: NOW - 8_000, endsAt: NOW + 12_000 };
    const first = atEightSeconds.fly!;

    const waspRngValues = [0.05, 0.4, 0.4, 1.2, 0.5];
    let index = 0;
    const waspRng = () => waspRngValues[index++] ?? 0.5;
    const waspHit = swatNaMosca(atEightSeconds, first.x, first.y, NOW, waspRng);
    expect(waspHit.state.fly!.kind).toBe("wasp");

    const afterWasp = { ...waspHit.state, fly: { ...waspHit.state.fly!, kind: "wasp" as const } };
    index = 0;
    const afterRng = () => waspRngValues[index++] ?? 0.5;
    const nextHit = swatNaMosca(afterWasp, afterWasp.fly!.x, afterWasp.fly!.y, NOW + 30, afterRng);
    expect(nextHit.state.fly!.kind).not.toBe("wasp");

    const goldRngValues = [0.95, 0.4, 0.4, 1.2, 0.5];
    index = 0;
    const goldHit = swatNaMosca(atEightSeconds, first.x, first.y, NOW, () => {
      return goldRngValues[index++] ?? 0.5;
    });
    expect(goldHit.state.fly!.kind).toBe("gold");
  });

  it("o placar nunca passa do teto de 20.000", () => {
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

    let state = startNaMosca(NOW, rng);
    for (let i = 0; i < 3; i += 1) {
      state = swatNaMosca(state, state.fly!.x, state.fly!.y, NOW + 100 + i * 100, rng).state;
    }
    const finish = tickNaMosca(state, NOW + NA_MOSCA_DURATION_MS + 5, rng);
    expect(finish.state.status).toBe("finished");
    const after = swatNaMosca(finish.state, 0.5, 0.5, NOW + NA_MOSCA_DURATION_MS + 10, rng);
    expect(after.events).toEqual([]);
    expect(after.state).toBe(finish.state);
    expect(resultOfNaMosca(finish.state)).toMatchObject({
      hits: 3,
      misses: 0,
      escaped: 0,
      stings: 0,
      bestCombo: 3,
      durationMs: NA_MOSCA_DURATION_MS,
    });
    expect(accuracyOfNaMosca({ hits: 0, misses: 0 })).toBe(0);
  });
});
