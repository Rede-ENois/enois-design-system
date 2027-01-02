import { describe, expect, it } from "vitest";

import type { LabirintoState } from "../../types/domain/games/labirinto-state.js";

import {
  LABIRINTO_COLS,
  LABIRINTO_DURATION_MS,
  LABIRINTO_EXIT_COL,
  LABIRINTO_EXIT_ROW,
  LABIRINTO_MAX_MISTAKES,
  LABIRINTO_RESPAWN_MS,
  LABIRINTO_ROOM_POINTS,
  LABIRINTO_ROWS,
  LABIRINTO_START_COL,
  LABIRINTO_START_ROW,
  LABIRINTO_STAR_POINTS,
  createLabirintoRng,
  finishLabirinto,
  generateLabirintoRoom,
  idleLabirinto,
  resultOfLabirinto,
  startLabirinto,
  tickLabirinto,
  tiltLabirinto,
} from "./labirinto.js";

const NOW = 1_000_000;

function openGrid(): string[] {
  const rows = Array.from({ length: LABIRINTO_ROWS }, () => "#".repeat(LABIRINTO_COLS));
  const inner = Array.from({ length: LABIRINTO_ROWS - 2 }, () => ".".repeat(LABIRINTO_COLS - 2));
  const grid = [
    "#".repeat(LABIRINTO_COLS),
    ...inner.map((row) => `#${row}#`),
    "#".repeat(LABIRINTO_COLS),
  ];
  grid[LABIRINTO_EXIT_ROW] =
    `${grid[LABIRINTO_EXIT_ROW]!.slice(0, LABIRINTO_EXIT_COL)}E${grid[LABIRINTO_EXIT_ROW]!.slice(LABIRINTO_EXIT_COL + 1)}`;
  return grid;
}

function startedState(overrides: Partial<LabirintoState> = {}): LabirintoState {
  const room = generateLabirintoRoom(createLabirintoRng(7), 1, 1);
  return {
    ...idleLabirinto(),
    status: "playing",
    grid: room.grid,
    stars: room.stars,
    startedAt: NOW,
    lastTickAt: NOW,
    ...overrides,
  };
}

describe("motor do Labirinto", () => {
  it("começa parado, com a bolinha no início e placar zerado", () => {
    const idle = idleLabirinto();
    expect(idle.status).toBe("idle");
    expect(idle.ballX).toBe(LABIRINTO_START_COL + 0.5);
    expect(idle.ballY).toBe(LABIRINTO_START_ROW + 0.5);
    expect(resultOfLabirinto(idle)).toEqual({
      score: 0,
      rooms: 0,
      stars: 0,
      mistakes: 0,
      durationMs: 0,
    });
    const ticked = tickLabirinto(idle, NOW + 16, createLabirintoRng(1));
    expect(ticked.state).toBe(idle);
    expect(ticked.events).toEqual([]);
  });

  it("gera sala 9x13 conexa com saída no canto oposto, 3 estrelas e buracos fora da rota", () => {
    for (let seed = 1; seed <= 12; seed++) {
      const { grid, stars } = generateLabirintoRoom(createLabirintoRng(seed), 1, 1);
      expect(grid).toHaveLength(LABIRINTO_ROWS);
      expect(grid.every((row) => row.length === LABIRINTO_COLS)).toBe(true);
      expect(grid[LABIRINTO_START_ROW]![LABIRINTO_START_COL]).toBe(".");
      expect(grid[LABIRINTO_EXIT_ROW]![LABIRINTO_EXIT_COL]).toBe("E");
      expect(stars).toHaveLength(3);
      expect(new Set(stars.map((star) => `${star.col},${star.row}`)).size).toBe(3);
      // Caminho do início até a saída sem passar por buraco.
      const seen = new Set<string>();
      const queue: Array<[number, number]> = [[LABIRINTO_START_COL, LABIRINTO_START_ROW]];
      seen.add(`${LABIRINTO_START_COL},${LABIRINTO_START_ROW}`);
      let reached = false;
      while (queue.length > 0) {
        const [col, row] = queue.shift()!;
        if (col === LABIRINTO_EXIT_COL && row === LABIRINTO_EXIT_ROW) {
          reached = true;
          break;
        }
        for (const [dx, dy] of [
          [0, -1],
          [1, 0],
          [0, 1],
          [-1, 0],
        ] as const) {
          const nc = col + dx;
          const nr = row + dy;
          const step = grid[nr]?.[nc];
          const key = `${nc},${nr}`;
          if ((step === "." || step === "E") && !seen.has(key)) {
            seen.add(key);
            queue.push([nc, nr]);
          }
        }
      }
      expect(reached).toBe(true);
      const holes = grid
        .join("")
        .split("")
        .filter((cell) => cell === "O").length;
      expect(holes).toBeGreaterThanOrEqual(3);
      for (const star of stars) {
        expect(grid[star.row]![star.col]).toBe(".");
      }
    }
  });

  it("inclinar move a bolinha na direção do vetor e a parede contém o rolamento", () => {
    const state = startedState({ grid: openGrid(), stars: [] });
    const tilted = tiltLabirinto(state, 1.4, 0);
    expect(tilted.tiltX).toBe(1);
    expect(tilted.tiltY).toBe(0);
    let next = tickLabirinto(tilted, NOW + 100, createLabirintoRng(1)).state;
    expect(next.ballX).toBeGreaterThan(state.ballX);
    expect(next.vx).toBeGreaterThan(0);
    // Inclinando para a direita por muito tempo, a bolinha bate na borda e não sai do tabuleiro.
    let now = NOW + 100;
    for (let i = 0; i < 120; i++) {
      now += 50;
      next = tickLabirinto(next, now, createLabirintoRng(1)).state;
    }
    expect(next.ballX).toBeLessThan(LABIRINTO_COLS);
    expect(next.ballX).toBeGreaterThan(1);
    expect(next.ballY).toBeGreaterThan(0);
    expect(next.ballY).toBeLessThan(LABIRINTO_ROWS);
  });

  it("coletar estrela soma 100 e marca a estrela como coletada", () => {
    const star = {
      id: 1,
      col: LABIRINTO_START_COL + 2,
      row: LABIRINTO_START_ROW,
      collected: false,
    };
    const state = startedState({
      grid: openGrid(),
      stars: [star],
      ballX: LABIRINTO_START_COL + 0.5,
      ballY: LABIRINTO_START_ROW + 0.5,
      vx: 2,
      tiltX: 1,
    });
    let next = state;
    let collected = false;
    for (let i = 1; i <= 150 && !collected; i++) {
      const ticked = tickLabirinto(next, NOW + i * 16, createLabirintoRng(1));
      next = ticked.state;
      collected = ticked.events.some((event) => event.type === "star");
    }
    expect(collected).toBe(true);
    expect(next.starsCollected).toBe(1);
    expect(next.stars[0]!.collected).toBe(true);
    expect(next.score).toBe(LABIRINTO_STAR_POINTS);
  });

  it("cair no buraco custa uma vida, renasce no início e a 3ª queda encerra a partida", () => {
    const grid = openGrid();
    const holeCol = LABIRINTO_START_COL + 2;
    grid[LABIRINTO_START_ROW] =
      `${grid[LABIRINTO_START_ROW]!.slice(0, holeCol)}O${grid[LABIRINTO_START_ROW]!.slice(holeCol + 1)}`;
    let state = startedState({
      grid,
      stars: [],
      ballX: holeCol + 0.5,
      ballY: LABIRINTO_START_ROW + 0.5,
    });
    let now = NOW;
    for (let fall = 1; fall <= LABIRINTO_MAX_MISTAKES; fall++) {
      const ticked = tickLabirinto(state, now + 16, createLabirintoRng(1));
      state = ticked.state;
      expect(ticked.events.some((event) => event.type === "fall")).toBe(true);
      expect(state.mistakes).toBe(fall);
      if (fall < LABIRINTO_MAX_MISTAKES) {
        expect(state.status).toBe("playing");
        expect(state.ballX).toBe(LABIRINTO_START_COL + 0.5);
        expect(state.ballY).toBe(LABIRINTO_START_ROW + 0.5);
        // Durante o respawn a bolinha fica imóvel mesmo inclinada.
        const during = tickLabirinto(
          tiltLabirinto(state, 1, 0),
          now + 100,
          createLabirintoRng(1),
        ).state;
        expect(during.ballX).toBe(LABIRINTO_START_COL + 0.5);
        expect(state.respawnUntil).toBe(now + 16 + LABIRINTO_RESPAWN_MS);
        now = state.respawnUntil;
        state = {
          ...state,
          ballX: holeCol + 0.5,
          ballY: LABIRINTO_START_ROW + 0.5,
        };
      }
    }
    expect(state.status).toBe("finished");
    expect(state.finishReason).toBe("mistakes");
    expect(resultOfLabirinto(state).mistakes).toBe(LABIRINTO_MAX_MISTAKES);
  });

  it("alcançar a saída soma 300, conta a sala e abre uma nova sala", () => {
    const grid = openGrid();
    const state = startedState({
      grid,
      stars: [],
      ballX: LABIRINTO_EXIT_COL + 0.5,
      ballY: LABIRINTO_EXIT_ROW + 0.5,
      rooms: 0,
    });
    const ticked = tickLabirinto(state, NOW + 16, createLabirintoRng(3));
    expect(ticked.events.some((event) => event.type === "room")).toBe(true);
    expect(ticked.state.rooms).toBe(1);
    expect(ticked.state.score).toBe(LABIRINTO_ROOM_POINTS);
    expect(ticked.state.ballX).toBe(LABIRINTO_START_COL + 0.5);
    expect(ticked.state.ballY).toBe(LABIRINTO_START_ROW + 0.5);
    expect(ticked.state.grid).not.toEqual(grid);
    expect(ticked.state.stars).toHaveLength(3);
  });

  it("encerra sozinho ao completar 60 s e encerrar manualmente mantém a pontuação", () => {
    const state = startedState({
      grid: openGrid(),
      stars: [],
      score: 500,
      rooms: 1,
      starsCollected: 2,
    });
    const timedOut = tickLabirinto(state, NOW + LABIRINTO_DURATION_MS, createLabirintoRng(1));
    expect(timedOut.state.status).toBe("finished");
    expect(timedOut.state.finishReason).toBe("time");
    expect(timedOut.events.some((event) => event.type === "finish")).toBe(true);
    expect(resultOfLabirinto(timedOut.state)).toEqual({
      score: 500,
      rooms: 1,
      stars: 2,
      mistakes: 0,
      durationMs: LABIRINTO_DURATION_MS,
    });

    const manual = finishLabirinto(state, NOW + 4_000);
    expect(manual.state.status).toBe("finished");
    expect(manual.state.finishReason).toBe("manual");
    expect(resultOfLabirinto(manual.state)).toEqual({
      score: 500,
      rooms: 1,
      stars: 2,
      mistakes: 0,
      durationMs: 4_000,
    });
    expect(finishLabirinto(manual.state, NOW + 5_000).state).toBe(manual.state);
  });

  it("um quadro de 250 ms move a bola igual a passos de 10 ms (independente de FPS)", () => {
    const rng = createLabirintoRng(5);
    const base = startedState({
      grid: openGrid(),
      stars: [],
      tiltX: 1,
      tiltY: 0.4,
    });
    const big = tickLabirinto(base, NOW + 250, rng);
    let small = base;
    for (let passo = 1; passo <= 25; passo += 1) {
      small = tickLabirinto(small, NOW + passo * 10, rng).state;
    }
    expect(big.state.ballX).toBeCloseTo(small.ballX, 2);
    expect(big.state.ballY).toBeCloseTo(small.ballY, 2);
  });
});
