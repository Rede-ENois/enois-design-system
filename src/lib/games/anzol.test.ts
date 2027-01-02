import { describe, expect, it } from "vitest";

import type { AnzolSpecies } from "../../types/domain/games/anzol-species.js";
import type { AnzolState } from "../../types/domain/games/anzol-state.js";

import {
  ANZOL_FIRST_SPAWN_MS,
  ANZOL_GOOD_WINDOW_PX,
  ANZOL_HOOK_X,
  ANZOL_MAX_MISTAKES,
  ANZOL_MAX_SCORE,
  ANZOL_PERFECT_WINDOW_PX,
  ANZOL_REFERENCE_WIDTH_PX,
  accuracyOfAnzol,
  anzolSpeedScale,
  createAnzolRng,
  finishAnzol,
  hookAnzol,
  idleAnzol,
  resultOfAnzol,
  startAnzol,
  tickAnzol,
} from "./anzol.js";

const NOW = 1_000_000;

function withEntity(
  state: AnzolState,
  species: AnzolSpecies,
  x: number,
  overrides: Partial<AnzolState> = {},
): AnzolState {
  return {
    ...state,
    entity: {
      id: 99,
      species,
      x,
      y: 0.5,
      speed: 0,
      direction: -1,
      spawnedAt: NOW,
    },
    lastTickAt: NOW,
    ...overrides,
  };
}

function spawnFirst(seed: number) {
  const rng = createAnzolRng(seed);
  const started = startAnzol(NOW, rng);
  const spawned = tickAnzol(started, NOW + ANZOL_FIRST_SPAWN_MS, rng);
  return { rng, started, state: spawned.state, events: spawned.events };
}

describe("motor do Anzol", () => {
  it("começa sem entidade e gera o primeiro peixe comum depois de 350 ms", () => {
    const rng = createAnzolRng(7);
    const started = startAnzol(NOW, rng);
    expect(started.status).toBe("playing");
    expect(started.entity).toBeNull();
    expect(started.nextSpawnAt).toBe(NOW + ANZOL_FIRST_SPAWN_MS);
    const waiting = tickAnzol(started, NOW + 200, rng);
    expect(waiting.state).toBe(started);
    expect(waiting.events).toEqual([]);

    const spawned = tickAnzol(started, NOW + ANZOL_FIRST_SPAWN_MS, rng);
    const entity = spawned.state.entity;
    expect(entity).not.toBeNull();
    expect(entity).toMatchObject({ id: 1, species: "common" });
    expect(Math.abs(entity!.x)).toBeCloseTo(1.12, 5);
    expect(entity!.y).toBeGreaterThanOrEqual(0.44);
    expect(entity!.y).toBeLessThanOrEqual(0.56);
    expect(entity!.speed).toBeGreaterThan(0.2);
    expect(spawned.state.spawnCount).toBe(1);
    expect(spawned.state.lastSpecies).toBe("common");
    expect(spawned.events).toEqual([]);
  });

  it("move a entidade na direção dela, limitada a 250 ms por quadro, e é determinístico", () => {
    const a = spawnFirst(11);
    const b = spawnFirst(11);
    const movedA = tickAnzol(a.state, NOW + ANZOL_FIRST_SPAWN_MS + 100, a.rng);
    const movedB = tickAnzol(b.state, NOW + ANZOL_FIRST_SPAWN_MS + 100, b.rng);
    expect(movedA.state.entity!.x).toBeCloseTo(movedB.state.entity!.x, 10);
    const delta = movedA.state.entity!.x - a.state.entity!.x;
    expect(Math.sign(delta)).toBe(a.state.entity!.direction);
    expect(Math.abs(delta)).toBeCloseTo(a.state.entity!.speed * 0.1, 10);

    const hugeDt = tickAnzol(a.state, NOW + ANZOL_FIRST_SPAWN_MS + 4_000, a.rng);
    expect(Math.abs(hugeDt.state.entity!.x - a.state.entity!.x)).toBeCloseTo(
      a.state.entity!.speed * 0.25,
      10,
    );
  });

  it("nasce no horário agendado e já avança o tempo do quadro longo", () => {
    const rngBig = createAnzolRng(11);
    const big = tickAnzol(startAnzol(NOW, rngBig), NOW + ANZOL_FIRST_SPAWN_MS + 250, rngBig);
    const entity = big.state.entity!;
    expect(entity.spawnedAt).toBe(NOW + ANZOL_FIRST_SPAWN_MS);
    expect(Math.abs(entity.x)).toBeCloseTo(1.12 - entity.speed * 0.25, 8);

    const rngSmall = createAnzolRng(11);
    let small = startAnzol(NOW, rngSmall);
    small = tickAnzol(small, NOW + ANZOL_FIRST_SPAWN_MS, rngSmall).state;
    small = tickAnzol(small, NOW + ANZOL_FIRST_SPAWN_MS + 250, rngSmall).state;
    expect(small.entity).toMatchObject({
      id: entity.id,
      species: entity.species,
      spawnedAt: entity.spawnedAt,
    });
    expect(small.entity!.x).toBeCloseTo(entity.x, 10);
  });

  it("fisgar no centro perfeito ou na borda boa soma pontos, combo e agenda o próximo", () => {
    const rng = createAnzolRng(21);
    const base = startAnzol(NOW, rng);
    const goodState = withEntity(base, "common", ANZOL_HOOK_X + 0.06);
    const good = hookAnzol(goodState, NOW, rng);
    expect(good.events).toEqual([
      {
        type: "catch",
        species: "common",
        perfect: false,
        points: 90,
        combo: 1,
        x: ANZOL_HOOK_X + 0.06,
        y: 0.5,
      },
    ]);
    expect(good.state).toMatchObject({
      score: 90,
      combo: 1,
      bestCombo: 1,
      caught: 1,
      perfects: 0,
      misses: 0,
    });
    expect(good.state.entity).toBeNull();
    expect(good.state.nextSpawnAt).toBeGreaterThan(NOW);

    const perfectState = withEntity(good.state, "golden", ANZOL_HOOK_X + 0.01, {
      lastTickAt: NOW + 500,
    });
    const perfect = hookAnzol(perfectState, NOW + 500, rng);
    expect(perfect.events[0]).toMatchObject({
      type: "catch",
      species: "golden",
      perfect: true,
      points: 320 + 20,
      combo: 2,
    });
    expect(perfect.state.score).toBe(90 + 340);
    expect(perfect.state.perfects).toBe(1);
    expect(perfect.state.bestCombo).toBe(2);

    const fastState = withEntity(perfect.state, "fast", ANZOL_HOOK_X, {
      lastTickAt: NOW + 900,
    });
    const fast = hookAnzol(fastState, NOW + 900, rng);
    const perfectEdge = ANZOL_HOOK_X + (ANZOL_PERFECT_WINDOW_PX - 1) / ANZOL_REFERENCE_WIDTH_PX;
    expect(fast.events[0]).toMatchObject({ species: "fast", perfect: true, combo: 3 });
    expect(fast.state.score).toBe(90 + 340 + 200 + 30);
    const edgeState = withEntity(fast.state, "common", perfectEdge, {
      lastTickAt: NOW + 1_200,
    });
    expect(hookAnzol(edgeState, NOW + 1_200, rng).events[0]).toMatchObject({ perfect: true });
  });

  it("usa janelas de fisga em pixels, iguais em qualquer largura de arena", () => {
    const rng = createAnzolRng(29);
    const base = startAnzol(NOW, rng);
    const width = ANZOL_REFERENCE_WIDTH_PX;
    const goodEdge = ANZOL_HOOK_X + (ANZOL_GOOD_WINDOW_PX - 0.5) / width;
    const goodOut = ANZOL_HOOK_X + (ANZOL_GOOD_WINDOW_PX + 0.5) / width;
    const perfectEdge = ANZOL_HOOK_X + (ANZOL_PERFECT_WINDOW_PX - 0.5) / width;
    const perfectOut = ANZOL_HOOK_X + (ANZOL_PERFECT_WINDOW_PX + 0.5) / width;

    const good = hookAnzol(withEntity(base, "common", goodEdge), NOW, rng, width);
    expect(good.events[0]).toMatchObject({ type: "catch", perfect: false });
    const fail = hookAnzol(withEntity(base, "common", goodOut), NOW, rng, width);
    expect(fail.events[0]).toMatchObject({ type: "miss", reason: "empty" });
    const perfect = hookAnzol(withEntity(base, "common", perfectEdge), NOW, rng, width);
    expect(perfect.events[0]).toMatchObject({ type: "catch", perfect: true });
    const almost = hookAnzol(withEntity(base, "common", perfectOut), NOW, rng, width);
    expect(almost.events[0]).toMatchObject({ type: "catch", perfect: false });

    // Mesma posição normalizada tem resultado físico coerente: 0,04 da largura são 20 px numa
    // arena de 500 px (bate) e 40 px numa de 1000 px (fora da janela de 38 px).
    const normalized = ANZOL_HOOK_X + 0.04;
    expect(
      hookAnzol(withEntity(base, "common", normalized), NOW, rng, 500).events[0],
    ).toMatchObject({ type: "catch" });
    expect(
      hookAnzol(withEntity(base, "common", normalized), NOW, rng, 1_000).events[0],
    ).toMatchObject({ type: "miss", reason: "empty" });
    // Sem largura informada, usa a arena de referência (500 px).
    expect(hookAnzol(withEntity(base, "common", goodEdge), NOW, rng).events[0]).toMatchObject({
      type: "catch",
    });
  });

  it("lixo fisgado ou peixe fora da janela contam erro e limpam a entidade", () => {
    const rng = createAnzolRng(31);
    const base = startAnzol(NOW, rng);
    const trash = hookAnzol(withEntity(base, "trash", ANZOL_HOOK_X), NOW, rng);
    expect(trash.events[0]).toMatchObject({ type: "miss", reason: "trash", misses: 1 });
    expect(trash.state.misses).toBe(1);
    expect(trash.state.entity).toBeNull();
    expect(trash.state.score).toBe(0);

    const early = hookAnzol(withEntity(base, "common", 0.82), NOW, rng);
    expect(early.events[0]).toMatchObject({ type: "miss", reason: "empty", misses: 1, x: 0.82 });
    expect(early.state.entity).toBeNull();
    expect(early.state.combo).toBe(0);

    const emptyGap = hookAnzol({ ...base, nextSpawnAt: NOW + 800 }, NOW, rng);
    expect(emptyGap.events[0]).toMatchObject({
      type: "miss",
      reason: "empty",
      misses: 1,
      x: ANZOL_HOOK_X,
    });
    expect(emptyGap.state.entity).toBeNull();
  });

  it("lixo que passa direto não custa erro; peixe que escapa custa", () => {
    const rng = createAnzolRng(41);
    const base = startAnzol(NOW, rng);
    const trash: AnzolState = {
      ...base,
      entity: {
        id: 1,
        species: "trash",
        x: 1.1,
        y: 0.5,
        speed: 1,
        direction: 1,
        spawnedAt: NOW,
      },
      lastTickAt: NOW,
    };
    const passed = tickAnzol(trash, NOW + 120, rng);
    expect(passed.events).toEqual([]);
    expect(passed.state.misses).toBe(0);
    expect(passed.state.entity).toBeNull();
    expect(passed.state.nextSpawnAt).toBeGreaterThan(NOW + 120);

    const fish: AnzolState = {
      ...base,
      entity: {
        id: 2,
        species: "common",
        x: -1.1,
        y: 0.5,
        speed: 1,
        direction: -1,
        spawnedAt: NOW,
      },
      lastTickAt: NOW,
    };
    const escaped = tickAnzol(fish, NOW + 120, rng);
    expect(escaped.events[0]).toMatchObject({
      type: "miss",
      reason: "escaped",
      misses: 1,
    });
    expect(escaped.state.status).toBe("playing");
    expect(escaped.state.entity).toBeNull();
    expect(escaped.state.misses).toBe(1);
  });

  it("o terceiro erro encerra a partida com duração e resultado", () => {
    const rng = createAnzolRng(51);
    let state = startAnzol(NOW, rng);
    for (let error = 1; error <= ANZOL_MAX_MISTAKES; error += 1) {
      const at = NOW + error * 500;
      const result = hookAnzol({ ...state, lastTickAt: at - 100 }, at, rng);
      expect(result.state.misses).toBe(error);
      if (error < ANZOL_MAX_MISTAKES) {
        expect(result.state.status).toBe("playing");
        expect(result.events.map((event) => event.type)).toEqual(["miss"]);
      } else {
        expect(result.state.status).toBe("finished");
        expect(result.events.map((event) => event.type)).toEqual(["miss", "finish"]);
      }
      state = result.state;
    }
    expect(state.finishedAt).toBe(NOW + 1_500);
    expect(resultOfAnzol(state)).toMatchObject({
      score: 0,
      mistakes: ANZOL_MAX_MISTAKES,
      durationMs: 1_500,
    });
    expect(hookAnzol(state, NOW + 2_000, rng).events).toEqual([]);
  });

  it("encerrar manualmente preserva o placar, e o teto de pontos é respeitado", () => {
    const rng = createAnzolRng(61);
    const base = startAnzol(NOW, rng);
    const nearCap = withEntity(base, "common", ANZOL_HOOK_X, {
      score: ANZOL_MAX_SCORE - 5,
    });
    const capped = hookAnzol(nearCap, NOW, rng);
    expect(capped.state.score).toBe(ANZOL_MAX_SCORE);
    expect(capped.events[0]).toMatchObject({ type: "catch", points: 5 });

    const finished = finishAnzol(capped.state, NOW + 4_200);
    expect(finished.events).toEqual([{ type: "finish" }]);
    expect(finished.state.status).toBe("finished");
    expect(resultOfAnzol(finished.state)).toMatchObject({
      score: ANZOL_MAX_SCORE,
      caught: 1,
      durationMs: 4_200,
    });
    expect(finishAnzol(finished.state, NOW + 5_000).state).toBe(finished.state);
    expect(resultOfAnzol(idleAnzol()).durationMs).toBe(0);
    expect(tickAnzol(idleAnzol(), NOW, rng).state.status).toBe("idle");
    expect(accuracyOfAnzol({ caught: 3, misses: 1 })).toBe(75);
    expect(accuracyOfAnzol({ caught: 0, misses: 0 })).toBe(0);
  });

  it("a dificuldade sobe com os acertos, satura e a distribuição de espécies é variada", () => {
    expect(anzolSpeedScale(0)).toBe(1);
    expect(anzolSpeedScale(5)).toBeGreaterThan(1);
    expect(anzolSpeedScale(100)).toBe(1.45);

    const simulate = (seed: number) => {
      const rng = createAnzolRng(seed);
      let state = startAnzol(NOW, rng);
      const seen: AnzolSpecies[] = [];
      for (let index = 0; index < 220; index += 1) {
        const result = tickAnzol({ ...state, entity: null, nextSpawnAt: NOW }, NOW, rng);
        const entity = result.state.entity!;
        seen.push(entity.species);
        expect(Math.abs(entity.x)).toBeCloseTo(1.12, 5);
        expect(entity.direction === 1 || entity.direction === -1).toBe(true);
        state = { ...result.state, entity: null, nextSpawnAt: NOW };
      }
      return seen;
    };
    const first = simulate(99);
    const second = simulate(99);
    const other = simulate(100);
    expect(first).toEqual(second);
    expect(first).not.toEqual(other);
    expect(new Set(first)).toEqual(new Set<AnzolSpecies>(["common", "fast", "golden", "trash"]));
    expect(first[0]).toBe("common");
    for (let index = 1; index < first.length; index += 1) {
      expect(!(first[index] === "trash" && first[index - 1] === "trash")).toBe(true);
      expect(!(first[index] === "golden" && first[index - 1] === "golden")).toBe(true);
    }
  });
});
