import { describe, expect, it } from "vitest";

import type { DesviaEntity } from "../../types/domain/games/desvia-entity.js";
import type { DesviaRng } from "../../types/domain/games/desvia-rng.js";
import type { DesviaState } from "../../types/domain/games/desvia-state.js";

import {
  DESVIA_FAST_METEOR_HITBOX_RADIUS_PX,
  DESVIA_FIRST_METEOR_MS,
  DESVIA_FIRST_STAR_MS,
  DESVIA_HIT_INVULNERABLE_MS,
  DESVIA_MAX_FRAME_MS,
  DESVIA_MAX_MISTAKES,
  DESVIA_MAX_SCORE,
  DESVIA_METEOR_HITBOX_RADIUS_PX,
  DESVIA_NEAR_MISS_GAP_PX,
  DESVIA_NEAR_MISS_POINTS,
  DESVIA_ROUTE_MS,
  DESVIA_SHIP_HITBOX_RADIUS_PX,
  DESVIA_SHIP_MARGIN,
  DESVIA_SHIP_SPEED,
  DESVIA_SHIP_Y,
  DESVIA_SHIP_Y_MAX,
  DESVIA_SHIP_Y_MIN,
  DESVIA_STAR_CATCH_RADIUS_PX,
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
  steerDesviaY,
  tickDesvia,
} from "./desvia.js";

const NOW = 1_000_000;
const ARENA = { width: 500, height: 460 };

function entity(overrides: Partial<DesviaEntity> = {}): DesviaEntity {
  return {
    id: 90,
    kind: "meteor",
    x: 0.5,
    y: DESVIA_SHIP_Y,
    speed: 0.001,
    fast: false,
    resolved: false,
    spawnedAt: NOW,
    ...overrides,
  };
}

function crossing(state: DesviaState, list: DesviaEntity[], lastTickAt: number): DesviaState {
  return { ...state, entities: list, lastTickAt, invulnerableUntil: 0 };
}

/** Avança em quadros regulares para simular vários ticks como no navegador. */
function advance(
  state: DesviaState,
  targetNow: number,
  rng: DesviaRng,
  stepMs = 16,
  arena = ARENA,
): { state: DesviaState; events: ReturnType<typeof tickDesvia>["events"] } {
  let current = state;
  const events: ReturnType<typeof tickDesvia>["events"] = [];
  let now = state.lastTickAt;
  while (now < targetNow && current.status === "playing") {
    now = Math.min(targetNow, now + stepMs);
    const next = tickDesvia(current, now, rng, arena);
    current = next.state;
    events.push(...next.events);
  }
  return { state: current, events };
}

describe("motor do Desvia", () => {
  it("começa parado, com a nave no centro e agenda o primeiro meteoro e a primeira estrela", () => {
    const idle = idleDesvia();
    expect(idle.status).toBe("idle");
    expect(idle.shipX).toBe(0.5);
    expect(idle.shipY).toBe(DESVIA_SHIP_Y);
    expect(idle.vx).toBe(0);
    expect(idle.vy).toBe(0);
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
    expect(started.shipY).toBe(DESVIA_SHIP_Y);
    expect(started.steer).toBe(0);
    expect(started.steerY).toBe(0);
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
      const { state } = advance(started, NOW + DESVIA_FIRST_STAR_MS, rng);
      return state;
    };
    const a = run(42);
    const b = run(42);
    const c = run(43);
    expect(a.entities).toEqual(b.entities);
    expect(a.nextMeteorAt).toBe(b.nextMeteorAt);
    expect(a.entities.some((item) => item.kind === "meteor")).toBe(true);
    expect(a.entities.some((item) => item.kind === "star")).toBe(true);
    const meteor = a.entities.find((item) => item.kind === "meteor")!;
    const star = a.entities.find((item) => item.kind === "star")!;
    expect(meteor.x).toBeGreaterThanOrEqual(0.09);
    expect(meteor.x).toBeLessThanOrEqual(0.91);
    expect(meteor.y).toBeGreaterThan(-0.05);
    expect(meteor.y).toBeLessThan(0.5);
    expect(meteor.speed).toBeGreaterThan(0.25);
    expect(meteor.fast).toBe(false);
    expect(star.x).toBeGreaterThanOrEqual(0.12);
    expect(star.x).toBeLessThanOrEqual(0.88);
    expect(star.speed).toBeGreaterThan(0.15);
    expect(a.entities.map((item) => item.x)).not.toEqual(c.entities.map((item) => item.x));
  });

  it("acelera e freia suave pelo teclado, limita a velocidade e respeita as bordas", () => {
    const rng = createDesviaRng(3);
    const started = startDesvia(NOW, rng);
    const held = steerDesvia(started, -1);
    expect(held.steer).toBe(-1);

    const firstFrame = tickDesvia(held, NOW + 16, rng, ARENA);
    const firstMove = 0.5 - firstFrame.state.shipX;
    expect(firstMove).toBeGreaterThan(0);
    // Aceleração suave: no primeiro quadro anda bem menos que a velocidade máxima.
    expect(firstMove).toBeLessThan(DESVIA_SHIP_SPEED * 0.016);

    const cruising = advance(held, NOW + 250, rng);
    const cruiseNow = cruising.state.lastTickAt;
    const cruiseFrame = tickDesvia(cruising.state, cruiseNow + 16, rng, ARENA);
    const cruiseMove = cruising.state.shipX - cruiseFrame.state.shipX;
    expect(cruiseMove).toBeGreaterThan(DESVIA_SHIP_SPEED * 0.016 * 0.85);
    expect(cruiseMove).toBeLessThanOrEqual(DESVIA_SHIP_SPEED * 0.016 * 1.05);

    // Soltar não para na hora: ainda desliza um pouco e freia até parar.
    const released = steerDesvia(cruiseFrame.state, 0);
    const brakeNow = released.lastTickAt;
    const braking = tickDesvia(released, brakeNow + 16, rng, ARENA);
    const brakeMove = braking.state.shipX - released.shipX;
    expect(brakeMove).toBeLessThan(0);
    expect(Math.abs(brakeMove)).toBeLessThan(Math.abs(cruiseMove));
    const settled = advance(released, brakeNow + 400, rng);
    const afterStop = tickDesvia(settled.state, settled.state.lastTickAt + 16, rng, ARENA);
    expect(afterStop.state.shipX).toBeCloseTo(settled.state.shipX, 4);
    expect(afterStop.state.vx).toBeCloseTo(0, 3);

    // Bordas: segurar para a direita para no limite, sem ultrapassar.
    const right = advance(steerDesvia(started, 1), NOW + 2_000, rng);
    expect(right.state.shipX).toBeCloseTo(1 - DESVIA_SHIP_MARGIN, 5);
    const beyond = tickDesvia(steerDesvia(right.state, 1), right.state.lastTickAt + 16, rng, ARENA);
    expect(beyond.state.shipX).toBe(1 - DESVIA_SHIP_MARGIN);
    expect(beyond.state.vx).toBe(0);

    // Quadro gigante é limitado para não teletransportar a nave.
    const huge = tickDesvia(held, NOW + 5_000, rng, ARENA);
    expect(huge.state.shipX).toBeGreaterThan(
      0.5 - (DESVIA_SHIP_SPEED * DESVIA_MAX_FRAME_MS) / 1_000 - 0.001,
    );
    expect(huge.state.shipX).toBeLessThan(0.5);
  });

  it("move na vertical com limites e normaliza a diagonal (mesma velocidade em qualquer direção)", () => {
    const rng = createDesviaRng(31);
    const started = startDesvia(NOW, rng);
    const down = advance(steerDesviaY(started, 1), NOW + 300, rng);
    expect(down.state.shipY).toBeGreaterThan(DESVIA_SHIP_Y);
    expect(down.state.shipY).toBeLessThanOrEqual(DESVIA_SHIP_Y_MAX);
    const farDown = advance(steerDesviaY(started, 1), NOW + 2_000, rng);
    expect(farDown.state.shipY).toBeCloseTo(DESVIA_SHIP_Y_MAX, 5);
    const up = advance(steerDesviaY(started, -1), NOW + 2_000, rng);
    expect(up.state.shipY).toBeCloseTo(DESVIA_SHIP_Y_MIN, 5);

    // Sem input vertical, a altura não muda (compatível com o controle antigo).
    const horizontal = advance(steerDesvia(started, 1), NOW + 450, rng);
    expect(horizontal.state.shipY).toBe(DESVIA_SHIP_Y);

    // Diagonal percorre a mesma distância em pixels que a horizontal, só que dividida nos eixos.
    const diagonal = advance(steerDesviaY(steerDesvia(started, 1), -1), NOW + 450, rng);
    const diagonalShipY = diagonal.state.shipY ?? DESVIA_SHIP_Y;
    const horizontalPx = (horizontal.state.shipX - 0.5) * ARENA.width;
    const diagonalPxX = (diagonal.state.shipX - 0.5) * ARENA.width;
    const diagonalPxY = (diagonalShipY - DESVIA_SHIP_Y) * ARENA.height;
    const diagonalPx = Math.hypot(diagonalPxX, diagonalPxY);
    expect(diagonalPxX).toBeGreaterThan(horizontalPx * 0.68);
    expect(diagonalPx).toBeCloseTo(horizontalPx, 0);
    expect(diagonalPx).toBeLessThan(horizontalPx * 1.06);
    expect(diagonalShipY).toBeGreaterThanOrEqual(DESVIA_SHIP_Y_MIN);
    expect(diagonalShipY).toBeLessThan(DESVIA_SHIP_Y);
  });

  it("aponta a nave pelo dedo/mouse em 2D com limites e ignora fora de partida", () => {
    const idle = idleDesvia();
    expect(pointDesvia(idle, 0.2)).toBe(idle);
    const rng = createDesviaRng(5);
    const started = startDesvia(NOW, rng);
    const pointed = pointDesvia(started, 0.25, 0.7);
    expect(pointed.shipX).toBe(0.25);
    expect(pointed.shipY).toBe(0.7);
    expect(pointed.steer).toBe(0);
    expect(pointed.steerY).toBe(0);
    expect(pointed.vx).toBe(0);
    expect(pointed.vy).toBe(0);
    // Forma antiga (só X) mantém a altura atual.
    expect(pointDesvia(pointed, 0.4).shipY).toBe(0.7);
    expect(pointDesvia(started, -3, -2).shipX).toBe(DESVIA_SHIP_MARGIN);
    expect(pointDesvia(started, -3, -2).shipY).toBe(DESVIA_SHIP_Y_MIN);
    expect(pointDesvia(started, 3, 9).shipX).toBe(1 - DESVIA_SHIP_MARGIN);
    expect(pointDesvia(started, 3, 9).shipY).toBe(DESVIA_SHIP_Y_MAX);
    const moved = steerDesvia(started, 1);
    expect(pointDesvia(moved, 0.6).steer).toBe(0);
    expect(steerDesvia(started, 1).steer).toBe(1);
    expect(steerDesviaY(started, -1).steerY).toBe(-1);
  });

  it("hitbox em pixels: encosta na borda, não bate sem sobreposição visual e respeita o meteoro rápido", () => {
    const rng = createDesviaRng(21);
    const base = startDesvia(NOW, rng);
    const hitRadius = DESVIA_SHIP_HITBOX_RADIUS_PX + DESVIA_METEOR_HITBOX_RADIUS_PX;
    const nearRadius = hitRadius + DESVIA_NEAR_MISS_GAP_PX;

    // Dentro da soma dos raios: bate (mesmo com a borda quase exata).
    const insideX = 0.5 + (hitRadius - 0.2) / ARENA.width;
    const inside = tickDesvia(crossing(base, [entity({ x: insideX })], NOW), NOW + 100, rng, ARENA);
    expect(inside.events.map((event) => event.type)).toEqual(["hit"]);
    expect(inside.state.mistakes).toBe(1);

    // Logo além da hitbox: não bate; vira rasante porque ainda está perto.
    const edgeX = 0.5 + (hitRadius + 0.4) / ARENA.width;
    const edge = tickDesvia(crossing(base, [entity({ x: edgeX })], NOW), NOW + 100, rng, ARENA);
    expect(edge.events.map((event) => event.type)).toEqual(["nearMiss"]);
    expect(edge.state.mistakes).toBe(0);
    expect(edge.state.nearMisses).toBe(1);
    expect(edge.state.score).toBe(1 + DESVIA_NEAR_MISS_POINTS);

    // Regressão da batida fantasma: 35 px de distância (sprites de 36 px + 30 px não se tocam)
    // batia com a largura antiga de 0,095 da arena; agora é só um rasante.
    const phantomX = 0.5 + 35 / ARENA.width;
    const phantom = tickDesvia(
      crossing(base, [entity({ x: phantomX })], NOW),
      NOW + 100,
      rng,
      ARENA,
    );
    expect(phantom.events.map((event) => event.type)).toEqual(["nearMiss"]);
    expect(phantom.state.mistakes).toBe(0);

    // Mais longe que a faixa de rasante: passa limpo.
    const cleanX = 0.5 + (nearRadius + 3) / ARENA.width;
    const clean = tickDesvia(crossing(base, [entity({ x: cleanX })], NOW), NOW + 100, rng, ARENA);
    expect(clean.events).toEqual([]);
    expect(clean.state.entities[0]?.resolved).toBe(true);

    // O meteoro rápido tem sprite e hitbox menores: 19 px bate no normal, mas não no rápido.
    const fastTestX = 0.5 + 19 / ARENA.width;
    const normalAt19 = tickDesvia(
      crossing(base, [entity({ x: fastTestX, fast: false })], NOW),
      NOW + 100,
      rng,
      ARENA,
    );
    expect(normalAt19.events.map((event) => event.type)).toEqual(["hit"]);
    const fastAt19 = tickDesvia(
      crossing(base, [entity({ x: fastTestX, fast: true })], NOW),
      NOW + 100,
      rng,
      ARENA,
    );
    expect(fastAt19.events.map((event) => event.type)).toEqual(["nearMiss"]);
    expect(fastAt19.state.mistakes).toBe(0);
    const fastHitX =
      0.5 +
      (DESVIA_SHIP_HITBOX_RADIUS_PX + DESVIA_FAST_METEOR_HITBOX_RADIUS_PX - 0.2) / ARENA.width;
    const fastHit = tickDesvia(
      crossing(base, [entity({ x: fastHitX, fast: true })], NOW),
      NOW + 100,
      rng,
      ARENA,
    );
    expect(fastHit.events.map((event) => event.type)).toEqual(["hit"]);
  });

  it("colide em qualquer ângulo e é independente da resolução/aspecto da arena", () => {
    const rng = createDesviaRng(23);
    const base = startDesvia(NOW, rng);
    const hitRadius = DESVIA_SHIP_HITBOX_RADIUS_PX + DESVIA_METEOR_HITBOX_RADIUS_PX;

    // Deslocamento vertical dentro do raio: também bate (antes só o eixo X importava).
    const verticalX = 0.5 + 8 / ARENA.width;
    const verticalY =
      DESVIA_SHIP_Y - Math.sqrt(hitRadius * hitRadius - 8 * 8) / ARENA.height + 4 / ARENA.height;
    const vertical = tickDesvia(
      crossing(base, [entity({ x: verticalX, y: verticalY })], NOW),
      NOW + 100,
      rng,
      ARENA,
    );
    expect(vertical.events.map((event) => event.type)).toEqual(["hit"]);

    // Fora do círculo mesmo com X próximo: não bate.
    const cornerY = DESVIA_SHIP_Y - (hitRadius + 2) / ARENA.height;
    const corner = tickDesvia(
      crossing(base, [entity({ x: verticalX, y: cornerY, speed: 0.001 })], NOW),
      NOW + 100,
      rng,
      ARENA,
    );
    expect(corner.events).toEqual([]);
    expect(corner.state.mistakes).toBe(0);

    // Meteoro vindo de cima em alta velocidade é detectado no substep certo (sem atravessar).
    const fastFall = tickDesvia(
      crossing(base, [entity({ x: 0.5, y: DESVIA_SHIP_Y - 0.1, speed: 0.7 })], NOW),
      NOW + 100,
      rng,
      ARENA,
    );
    expect(fastFall.events.map((event) => event.type)).toEqual(["hit"]);

    // Mesma distância física em pixels em telas de larguras diferentes: mesmo resultado.
    for (const arena of [
      { width: 320, height: 400 },
      { width: 700, height: 460 },
      { width: 500, height: 800 },
    ]) {
      const nearEdgeX = 0.5 + (hitRadius - 0.5) / arena.width;
      const hits = tickDesvia(
        crossing(base, [entity({ x: nearEdgeX, y: DESVIA_SHIP_Y })], NOW),
        NOW + 100,
        rng,
        arena,
      );
      expect(hits.state.mistakes).toBe(1);
      const justOutX = 0.5 + 25 / arena.width;
      const misses = tickDesvia(
        crossing(base, [entity({ x: justOutX, y: DESVIA_SHIP_Y })], NOW),
        NOW + 100,
        rng,
        arena,
      );
      expect(misses.state.mistakes).toBe(0);
      expect(misses.events.some((event) => event.type === "hit")).toBe(false);
    }
  });

  it("pega estrela por proximidade em pixels e soma pontos com a distância", () => {
    const rng = createDesviaRng(9);
    const base = startDesvia(NOW, rng);
    const star = entity({ kind: "star", x: 0.5, y: DESVIA_SHIP_Y });
    const hit = tickDesvia(crossing(base, [star], NOW), NOW + 100, rng, ARENA);
    expect(hit.events).toEqual([
      { type: "collect", points: DESVIA_STAR_POINTS, x: 0.5, y: DESVIA_SHIP_Y },
    ]);
    expect(hit.state.stars).toBe(1);
    expect(hit.state.bonusScore).toBe(DESVIA_STAR_POINTS);
    expect(hit.state.score).toBe(1 + DESVIA_STAR_POINTS);
    expect(hit.state.entities).toEqual([]);

    // Na borda da soma dos raios: pega; logo além: não pega.
    const catchSum = DESVIA_SHIP_HITBOX_RADIUS_PX + DESVIA_STAR_CATCH_RADIUS_PX;
    const edge = tickDesvia(
      crossing(base, [entity({ kind: "star", x: 0.5 + (catchSum - 0.2) / ARENA.width })], NOW),
      NOW + 100,
      rng,
      ARENA,
    );
    expect(edge.state.stars).toBe(1);
    const justOut = tickDesvia(
      crossing(
        base,
        [
          entity({
            kind: "star",
            x: 0.5 + (catchSum + 0.5) / ARENA.width,
            y: DESVIA_SHIP_Y - 0.02,
          }),
        ],
        NOW,
      ),
      NOW + 100,
      rng,
      ARENA,
    );
    expect(justOut.state.stars).toBe(0);

    const farStar = entity({ kind: "star", x: 0.9, y: DESVIA_SHIP_Y });
    const missed = tickDesvia(crossing(base, [farStar], NOW), NOW + 100, rng, ARENA);
    expect(missed.events).toEqual([]);
    expect(missed.state.stars).toBe(0);
    expect(missed.state.entities[0]?.resolved).toBe(true);
  });

  it("dá bônus de rasante uma única vez e ignora o meteoro distante", () => {
    const rng = createDesviaRng(11);
    const base = startDesvia(NOW, rng);
    const nearX = 0.5 + 30 / ARENA.width;
    const near = entity({ x: nearX, y: DESVIA_SHIP_Y - 0.01, speed: 0.2 });
    const grazed = tickDesvia(crossing(base, [near], NOW), NOW + 100, rng, ARENA);
    expect(grazed.events).toEqual([
      { type: "nearMiss", points: DESVIA_NEAR_MISS_POINTS, x: nearX, y: DESVIA_SHIP_Y },
    ]);
    expect(grazed.state.nearMisses).toBe(1);
    expect(grazed.state.mistakes).toBe(0);
    expect(grazed.state.score).toBe(1 + DESVIA_NEAR_MISS_POINTS);
    expect(grazed.state.entities[0]?.resolved).toBe(true);

    // Continuar caindo não paga rasante de novo.
    const again = tickDesvia(grazed.state, NOW + 200, rng, ARENA);
    expect(again.events).toEqual([]);
    expect(again.state.nearMisses).toBe(1);

    const far = entity({ x: 0.95, y: DESVIA_SHIP_Y - 0.01, speed: 0.2 });
    const passed = tickDesvia(crossing(base, [far], NOW), NOW + 100, rng, ARENA);
    expect(passed.events).toEqual([]);
    expect(passed.state.nearMisses).toBe(0);
    expect(passed.state.score).toBe(1);
  });

  it("bate uma vez, fica invulnerável por 1,1 s e encerra na terceira batida", () => {
    const rng = createDesviaRng(13);
    const base = startDesvia(NOW, rng);
    const first = tickDesvia(crossing(base, [entity()], NOW), NOW + 100, rng, ARENA);
    expect(first.events).toEqual([{ type: "hit", mistakes: 1, x: 0.5, y: DESVIA_SHIP_Y }]);
    expect(first.state.mistakes).toBe(1);
    expect(first.state.status).toBe("playing");
    expect(first.state.invulnerableUntil).toBeGreaterThan(NOW + DESVIA_HIT_INVULNERABLE_MS);
    expect(first.state.invulnerableUntil).toBeLessThanOrEqual(
      NOW + 100 + DESVIA_HIT_INVULNERABLE_MS,
    );
    expect(first.state.entities).toEqual([]);

    const shielded = tickDesvia(
      { ...first.state, entities: [entity({ id: 2 })], lastTickAt: NOW + 100 },
      NOW + 300,
      rng,
      ARENA,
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
      ARENA,
    );
    expect(second.state.mistakes).toBe(2);
    expect(second.state.mistakes + "").toBe("2");

    const third = tickDesvia(
      {
        ...second.state,
        entities: [entity({ id: 4 })],
        lastTickAt: NOW + 2_400,
        invulnerableUntil: 0,
      },
      NOW + 2_500,
      rng,
      ARENA,
    );
    expect(third.state.mistakes).toBe(DESVIA_MAX_MISTAKES);
    expect(third.state.status).toBe("finished");
    expect(third.state.finishReason).toBe("mistakes");
    expect(third.state.finishedAt).toBeGreaterThanOrEqual(NOW + 2_400);
    expect(third.state.finishedAt).toBeLessThanOrEqual(NOW + 2_500);
    expect(third.events.map((event) => event.type)).toEqual(["hit", "finish"]);
    expect(resultOfDesvia(third.state)).toMatchObject({ mistakes: 3 });
    expect(resultOfDesvia(third.state).durationMs).toBeGreaterThanOrEqual(2_400);
    expect(resultOfDesvia(third.state).durationMs).toBeLessThanOrEqual(2_500);
  });

  it("fecha a rota em 45 s sozinho, limita o placar e não avança depois de encerrado", () => {
    const rng = createDesviaRng(17);
    const started = startDesvia(NOW, rng);
    const end = tickDesvia(started, NOW + DESVIA_ROUTE_MS, rng, ARENA);
    expect(end.events.map((event) => event.type)).toContain("finish");
    expect(end.state.status).toBe("finished");
    expect(end.state.finishReason).toBe("route");
    expect(end.state.finishedAt).toBe(NOW + DESVIA_ROUTE_MS);
    expect(end.state.score).toBe(45 * 16);
    expect(resultOfDesvia(end.state).durationMs).toBe(DESVIA_ROUTE_MS);

    const after = tickDesvia(end.state, NOW + DESVIA_ROUTE_MS + 5_000, rng, ARENA);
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
      ARENA,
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
    expect(desviaMeteorIntervalMs(0)).toBe(780);
    expect(desviaMeteorIntervalMs(45_000)).toBeLessThan(desviaMeteorIntervalMs(0));
    expect(desviaMeteorIntervalMs(45_000)).toBeGreaterThanOrEqual(360);
    expect(desviaMeteorIntervalMs(600_000)).toBe(360);
    expect(desviaMeteorSpeed(0)).toBeCloseTo(0.34, 5);
    expect(desviaMeteorSpeed(45_000)).toBeLessThanOrEqual(0.7);
    expect(desviaMeteorSpeed(600_000)).toBe(0.7);
    expect(desviaStarSpeed(0)).toBeCloseTo(0.2, 5);
    expect(desviaStarSpeed(600_000)).toBeLessThanOrEqual(0.34);
  });

  it("mantém dificuldade progressiva e variada em uma rota longa inteira", () => {
    const rng = createDesviaRng(77);
    const started: DesviaState = {
      ...startDesvia(NOW, rng),
      invulnerableUntil: NOW + DESVIA_ROUTE_MS + 10_000,
    };
    let current = started;
    let sawFast = false;
    let sawDrift = false;
    let minSpeed = Number.POSITIVE_INFINITY;
    let maxSpeed = 0;
    for (let now = NOW + 16; now <= NOW + DESVIA_ROUTE_MS + 16; now += 16) {
      const next = tickDesvia(current, now, rng, ARENA);
      current = next.state;
      for (const item of current.entities) {
        if (item.kind !== "meteor") continue;
        if (item.fast) sawFast = true;
        if (item.drift) sawDrift = true;
        minSpeed = Math.min(minSpeed, item.speed);
        maxSpeed = Math.max(maxSpeed, item.speed);
        expect(item.x).toBeGreaterThanOrEqual(0.06 - 1e-9);
        expect(item.x).toBeLessThanOrEqual(0.94 + 1e-9);
      }
      if (current.status === "finished") break;
    }
    expect(current.status).toBe("finished");
    expect(current.finishReason).toBe("route");
    expect(current.mistakes).toBe(0);
    expect(current.nearMisses).toBe(0);
    // Mais meteoros que o ritmo antigo (65–70 em 45 s), sem virar parede.
    expect(current.meteorCount).toBeGreaterThanOrEqual(70);
    expect(current.meteorCount).toBeLessThanOrEqual(115);
    expect(current.starSpawnCount).toBeGreaterThanOrEqual(14);
    expect(sawFast).toBe(true);
    expect(sawDrift).toBe(true);
    // Velocidade máxima respeita o teto (0,70 × 1,28 × jitter 1,12) e mínima fica perto do piso.
    expect(maxSpeed).toBeLessThanOrEqual(0.7 * 1.28 * 1.12 + 1e-9);
    expect(minSpeed).toBeGreaterThanOrEqual(0.34 * 0.88 - 1e-9);
  });

  it("roda igual em 10, 30, 60 e 120 FPS (movimento, spawns e colisões)", () => {
    const simulate = (fps: number) => {
      const rng = createDesviaRng(101);
      const step = 1_000 / fps;
      let state: DesviaState = steerDesviaY(steerDesvia(startDesvia(NOW, rng), 1), 1);
      let now = NOW;
      let meteorCount = 0;
      while (now < NOW + 900) {
        now = Math.min(NOW + 900, now + step);
        state = tickDesvia(state, now, rng, ARENA).state;
        meteorCount = state.meteorCount;
      }
      return { state, meteorCount };
    };
    const base = simulate(60);
    expect(base.meteorCount).toBe(1);
    for (const fps of [10, 30, 120]) {
      const run = simulate(fps);
      expect(run.meteorCount).toBe(base.meteorCount);
      expect(run.state.shipX).toBeCloseTo(base.state.shipX, 2);
      expect(run.state.shipY ?? DESVIA_SHIP_Y).toBeCloseTo(base.state.shipY ?? DESVIA_SHIP_Y, 2);
      expect(run.state.entities.length).toBe(base.state.entities.length);
      for (let index = 0; index < base.state.entities.length; index += 1) {
        const expected = base.state.entities[index]!;
        const got = run.state.entities[index]!;
        expect(got.x).toBeCloseTo(expected.x, 2);
        expect(got.y).toBeCloseTo(expected.y, 2);
      }
    }
  });
});
