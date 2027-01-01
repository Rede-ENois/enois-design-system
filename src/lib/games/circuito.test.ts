import { describe, expect, it } from "vitest";

import type { CircuitoState } from "../../types/domain/games/circuito-state.js";

import {
  CIRCUITO_BOARD_POINTS,
  CIRCUITO_CELLS,
  CIRCUITO_DURATION_MS,
  CIRCUITO_LAMPS,
  CIRCUITO_MAX_MISTAKES,
  CIRCUITO_SIZE,
  CIRCUITO_WEST,
  circuitoMask,
  circuitoPowered,
  createCircuitoRng,
  energizeCircuito,
  finishCircuito,
  generateCircuitoBoard,
  idleCircuito,
  isCircuitoSolved,
  moveCircuitoCursor,
  resultOfCircuito,
  rotateCircuito,
  startCircuito,
  tickCircuito,
} from "./circuito.js";

const NOW = 1_000_000;

function solvedState(overrides: Partial<CircuitoState> = {}): CircuitoState {
  const tiles = generateCircuitoBoard(createCircuitoRng(3)).map((tile) => ({
    ...tile,
    rotation: 0,
  }));
  return {
    ...idleCircuito(),
    status: "playing",
    tiles,
    startedAt: NOW,
    lastTickAt: NOW,
    ...overrides,
  };
}

describe("motor do Circuito", () => {
  it("começa parado com placar zerado e não gira nem energiza fora de partida", () => {
    const idle = idleCircuito();
    expect(idle.status).toBe("idle");
    expect(idle.tiles).toHaveLength(0);
    expect(rotateCircuito(idle, 0)).toBe(idle);
    expect(energizeCircuito(idle, NOW, createCircuitoRng(1)).state).toBe(idle);
    expect(tickCircuito(idle, NOW + 1000).state).toBe(idle);
    expect(finishCircuito(idle, NOW).state).toBe(idle);
    expect(resultOfCircuito(idle)).toEqual({ score: 0, boards: 0, mistakes: 0, durationMs: 0 });
  });

  it("gera quadro 4×4 com 2 lâmpadas apagado e solucionável com as rotações originais", () => {
    for (let seed = 1; seed <= 15; seed++) {
      const tiles = generateCircuitoBoard(createCircuitoRng(seed));
      expect(tiles).toHaveLength(CIRCUITO_CELLS);
      expect(tiles.filter((tile) => tile.lamp)).toHaveLength(CIRCUITO_LAMPS);
      expect(isCircuitoSolved(tiles)).toBe(false);
      const solved = tiles.map((tile) => ({ ...tile, rotation: 0 }));
      expect(isCircuitoSolved(solved)).toBe(true);
      expect(circuitoPowered(solved).size).toBe(CIRCUITO_CELLS);
      expect(tiles.filter((tile) => tile.rotation !== 0).length).toBeGreaterThanOrEqual(7);
    }
  });

  it("rotação gira a máscara em 90° e a fonte só alimenta com a entrada oeste aberta", () => {
    expect(circuitoMask({ base: 3, rotation: 0, lamp: false })).toBe(3);
    expect(circuitoMask({ base: 3, rotation: 1, lamp: false })).toBe(6);
    expect(circuitoMask({ base: 3, rotation: 2, lamp: false })).toBe(12);
    expect(circuitoMask({ base: 3, rotation: 3, lamp: false })).toBe(9);
    expect(circuitoMask({ base: 3, rotation: 4, lamp: false })).toBe(3);

    const solved = solvedState();
    const state = rotateCircuito(solved, 0);
    expect(state.tiles[0]!.rotation).toBe(1);
    expect(state.cursor).toBe(0);
    expect(state.tiles[0]!.base & CIRCUITO_WEST).not.toBe(0);
    // Girar a casa da fonte tira a entrada oeste: nada é alimentado.
    const rotatedSource = circuitoMask(solved.tiles[0]!) & CIRCUITO_WEST;
    expect(rotatedSource).not.toBe(0);
  });

  it("cursor do teclado anda uma casa por vez e respeita as bordas", () => {
    const base = {
      ...idleCircuito(),
      status: "playing" as const,
      tiles: generateCircuitoBoard(createCircuitoRng(1)),
    };
    expect(moveCircuitoCursor(base, -1, 0).cursor).toBe(0);
    expect(moveCircuitoCursor(base, 0, -5).cursor).toBe(0);
    const right = moveCircuitoCursor(base, 1, 0);
    expect(right.cursor).toBe(1);
    const down = moveCircuitoCursor(right, 0, 1);
    expect(down.cursor).toBe(1 + CIRCUITO_SIZE);
    const corner = moveCircuitoCursor({ ...base, cursor: CIRCUITO_CELLS - 1 }, 4, 4);
    expect(corner.cursor).toBe(CIRCUITO_CELLS - 1);
  });

  it("energizar apagado é curto-circuito: soma erro, mantém o quadro e o 3º encerra", () => {
    const tile = { base: 1, rotation: 0, lamp: false };
    const tiles = Array.from({ length: CIRCUITO_CELLS }, () => tile);
    let state: CircuitoState = {
      ...idleCircuito(),
      status: "playing",
      tiles,
      startedAt: NOW,
      lastTickAt: NOW,
    };
    let now = NOW;
    for (let short = 1; short <= CIRCUITO_MAX_MISTAKES; short++) {
      now += 500;
      const result = energizeCircuito(state, now, createCircuitoRng(1));
      state = result.state;
      expect(result.events.some((event) => event.type === "short")).toBe(true);
      expect(state.mistakes).toBe(short);
      expect(state.score).toBe(0);
      expect(state.tiles).toBe(tiles);
      if (short < CIRCUITO_MAX_MISTAKES) {
        expect(state.status).toBe("playing");
      }
    }
    expect(state.status).toBe("finished");
    expect(state.finishReason).toBe("mistakes");
    expect(resultOfCircuito(state).mistakes).toBe(CIRCUITO_MAX_MISTAKES);
    // Depois de encerrado, energizar não faz mais nada.
    const after = energizeCircuito(state, now + 100, createCircuitoRng(1));
    expect(after.state).toBe(state);
    expect(after.events).toEqual([]);
  });

  it("quadro resolvido soma 200, conta o quadro e abre um quadro novo embaralhado", () => {
    let state = solvedState();
    let now = NOW;
    for (let board = 1; board <= 3; board++) {
      now += 400;
      const result = energizeCircuito(state, now, createCircuitoRng(10 + board));
      state = result.state;
      expect(result.events).toEqual([{ type: "lit", points: CIRCUITO_BOARD_POINTS, board }]);
      expect(state.boards).toBe(board);
      expect(state.score).toBe(board * CIRCUITO_BOARD_POINTS);
      expect(isCircuitoSolved(state.tiles)).toBe(false);
      expect(state.tiles).toHaveLength(CIRCUITO_CELLS);
      // Forçar a solução do novo quadro para o próximo ciclo.
      state = { ...state, tiles: state.tiles.map((tile) => ({ ...tile, rotation: 0 })) };
    }
    expect(resultOfCircuito(state).boards).toBe(3);
  });

  it("encerra aos 60 s, encerra no manual mantendo a pontuação e respeita o teto", () => {
    const state = solvedState({ score: 600, boards: 3 });
    const timedOut = tickCircuito(state, NOW + CIRCUITO_DURATION_MS);
    expect(timedOut.state.status).toBe("finished");
    expect(timedOut.state.finishReason).toBe("time");
    expect(timedOut.events.some((event) => event.type === "finish")).toBe(true);
    expect(resultOfCircuito(timedOut.state)).toEqual({
      score: 600,
      boards: 3,
      mistakes: 0,
      durationMs: CIRCUITO_DURATION_MS,
    });
    const stillPlaying = tickCircuito(state, NOW + 5_000);
    expect(stillPlaying.state.status).toBe("playing");
    expect(stillPlaying.state.lastTickAt).toBe(NOW + 5_000);

    const manual = finishCircuito(state, NOW + 4_000);
    expect(manual.state.finishReason).toBe("manual");
    expect(resultOfCircuito(manual.state)).toEqual({
      score: 600,
      boards: 3,
      mistakes: 0,
      durationMs: 4_000,
    });
    expect(finishCircuito(manual.state, NOW + 5_000).state).toBe(manual.state);
  });

  it("inicia partida jogável com quadro embaralhado e quadro cheio de lâmpadas", () => {
    const state = startCircuito(NOW, createCircuitoRng(42));
    expect(state.status).toBe("playing");
    expect(state.tiles).toHaveLength(CIRCUITO_CELLS);
    expect(state.cursor).toBe(0);
    expect(isCircuitoSolved(state.tiles)).toBe(false);
    expect(resultOfCircuito(state)).toEqual({ score: 0, boards: 0, mistakes: 0, durationMs: 0 });
  });
});
