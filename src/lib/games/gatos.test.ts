import { describe, expect, it } from "vitest";

import type { GatosState } from "../../types/domain/games/gatos-state.js";

import {
  GATOS_BASE_INTERVAL_MS,
  GATOS_COLS,
  GATOS_LINE_POINTS,
  GATOS_MAX_DURATION_MS,
  GATOS_MAX_MISTAKES,
  GATOS_MAX_SCORE,
  GATOS_MIN_INTERVAL_MS,
  GATOS_PHRASES_PER_CAT,
  GATOS_PIECE_POINTS,
  GATOS_ROWS,
  createGatosRng,
  dropGatos,
  finishGatos,
  gatosDropInterval,
  gatosPieceCells,
  hardDropGatos,
  idleGatos,
  mirrorGatos,
  moveGatos,
  resultOfGatos,
  rotateGatos,
  startGatos,
  tickGatos,
} from "./gatos.js";

const NOW = 1_000_000;

function withActive(
  state: GatosState,
  cat: number,
  rotation: number,
  x: number,
  y = 0,
  mirrored = false,
): GatosState {
  return {
    ...state,
    active: { cat, rotation, mirrored, x, y, phrase: 0 },
  };
}

function sortCells(cells: readonly { x: number; y: number }[]) {
  return [...cells].sort((a, b) => a.y - b.y || a.x - b.x);
}

function emptyBoard(): number[][] {
  return Array.from({ length: GATOS_ROWS }, () => Array.from({ length: GATOS_COLS }, () => -1));
}

function bottomRowsFilledExceptFirstColumn(rows: number): number[][] {
  const board = emptyBoard();
  for (let y = GATOS_ROWS - rows; y < GATOS_ROWS; y += 1) {
    for (let x = 1; x < GATOS_COLS; x += 1) {
      board[y]![x] = 2;
    }
  }
  return board;
}

function blockSpawn(state: GatosState): GatosState {
  const board = emptyBoard();
  for (let x = 3; x <= 6; x += 1) board[0]![x] = 2;
  return { ...withActive(state, 1, 0, 0, 0), board };
}

describe("motor do Gatos", () => {
  it("define 7 peças com 4 células e rotações previsíveis", () => {
    for (let cat = 0; cat < 7; cat += 1) {
      expect(gatosPieceCells(cat, 0)).toHaveLength(4);
      for (let rotation = 0; rotation < 4; rotation += 1) {
        expect(gatosPieceCells(cat, rotation)).toHaveLength(4);
        for (const cell of gatosPieceCells(cat, rotation)) {
          expect(cell.x).toBeGreaterThanOrEqual(0);
          expect(cell.y).toBeGreaterThanOrEqual(0);
        }
      }
      expect(gatosPieceCells(cat, 4)).toEqual(gatosPieceCells(cat, 0));
    }
    const iHorizontal = gatosPieceCells(0, 0);
    const iVertical = gatosPieceCells(0, 1);
    expect(new Set(iHorizontal.map((cell) => cell.y)).size).toBe(1);
    expect(new Set(iVertical.map((cell) => cell.x)).size).toBe(1);
    expect(gatosPieceCells(1, 2)).toEqual(gatosPieceCells(1, 0));
  });

  it("embaralha 7-bag determinístico e sorteia falas de 0 a 9", () => {
    const runA = createGatosRng(7);
    const runB = createGatosRng(7);
    let a = startGatos(NOW, runA);
    let b = startGatos(NOW, runB);
    expect(a.active).not.toBeNull();
    expect(a.active!.cat).toBeGreaterThanOrEqual(0);
    expect(a.active!.cat).toBeLessThan(7);
    expect(a.active!.phrase).toBeGreaterThanOrEqual(0);
    expect(a.active!.phrase).toBeLessThan(GATOS_PHRASES_PER_CAT);
    expect(a.active).toEqual(b.active);
    const seen = [a.active!.cat];
    for (let index = 0; index < 6; index += 1) {
      a = hardDropGatos(a, NOW + 100 * (index + 1), runA).state;
      b = hardDropGatos(b, NOW + 100 * (index + 1), runB).state;
      expect(a.active).not.toBeNull();
      seen.push(a.active!.cat);
      expect(a.active!.cat).toBe(b.active!.cat);
      expect(a.active!.phrase).toBe(b.active!.phrase);
    }
    expect([...seen].sort()).toEqual([0, 1, 2, 3, 4, 5, 6]);
    const other = startGatos(NOW, createGatosRng(8));
    expect(other.active!.cat).not.toBe(startGatos(NOW, createGatosRng(7)).active!.cat);
  });

  it("move, respeita paredes, gira e não gira quando está bloqueado", () => {
    const rng = createGatosRng(11);
    let state = withActive(startGatos(NOW, rng), 2, 0, 4);
    expect(moveGatos(state, -1)).toMatchObject({ events: [{ type: "move", dx: -1 }] });
    state = moveGatos(state, -1).state;
    expect(state.active!.x).toBe(3);
    let left = state;
    for (let step = 0; step < 10; step += 1) left = moveGatos(left, -1).state;
    expect(left.active!.x).toBe(0);
    expect(moveGatos(left, -1).events).toEqual([]);
    let right = left;
    for (let step = 0; step < 20; step += 1) right = moveGatos(right, 1).state;
    expect(right.active!.x).toBe(GATOS_COLS - 3);
    expect(moveGatos(right, 1).events).toEqual([]);

    const rotated = rotateGatos(withActive(startGatos(NOW, rng), 0, 0, 3));
    expect(rotated.events).toEqual([{ type: "rotate" }]);
    expect(rotated.state.active!.rotation).toBe(1);
    expect(rotated.state.active!.x).toBe(3);
    const rotatedFour = [0, 1, 2, 3].reduce(
      (current, _) => rotateGatos(current).state,
      withActive(startGatos(NOW, rng), 0, 0, 3),
    );
    expect(rotatedFour.active!.rotation).toBe(0);
    expect(gatosPieceCells(rotatedFour.active!.cat, rotatedFour.active!.rotation)).toEqual(
      gatosPieceCells(0, 0),
    );

    // Sem espaço para a rotação: ocupa as células ao redor e nada muda.
    const blocked = withActive(startGatos(NOW, rng), 0, 1, 4, 0);
    const board = emptyBoard();
    for (let y = 0; y < GATOS_ROWS; y += 1) {
      for (let x = 2; x <= 6; x += 1) {
        if (!(x === 4 && y <= 3)) board[y]![x] = 1;
      }
    }
    const stuck = rotateGatos({ ...blocked, board });
    expect(stuck.events).toEqual([]);
    expect(stuck.state.active).toEqual(blocked.active);
  });

  it("gravidade desce a peça no intervalo, trava embaixo e acelera com linhas", () => {
    const rng = createGatosRng(21);
    const state = withActive(startGatos(NOW, rng), 1, 0, 0, 0);
    expect(gatosDropInterval(state)).toBe(GATOS_BASE_INTERVAL_MS);
    expect(tickGatos(state, NOW + GATOS_BASE_INTERVAL_MS - 1, rng).state).toBe(state);
    const ticked = tickGatos(state, NOW + GATOS_BASE_INTERVAL_MS, rng);
    expect(ticked.state.active!.y).toBe(1);
    expect(ticked.events).toEqual([]);
    const dropped = dropGatos(ticked.state, NOW + 2_000, rng);
    expect(dropped.state.active!.y).toBe(2);
    expect(dropped.events).toEqual([]);
    expect(gatosDropInterval({ ...state, lines: 4 })).toBe(GATOS_BASE_INTERVAL_MS - 80);
    expect(gatosDropInterval({ ...state, lines: 400 })).toBe(GATOS_MIN_INTERVAL_MS);

    // Coluna cheia até o topo: ao descer fora, trava e pontua 10 mesmo sem linha.
    const fullColumn = emptyBoard();
    for (let y = 0; y < GATOS_ROWS; y += 1) fullColumn[y]![0] = 3;
    const bottomed = withActive({ ...startGatos(NOW, rng), board: fullColumn }, 1, 0, 1, 0);
    const locked = hardDropGatos(bottomed, NOW + 500, rng);
    expect(locked.events[0]).toMatchObject({
      type: "lock",
      cat: 1,
      points: GATOS_PIECE_POINTS,
      lines: 0,
      combo: 0,
    });
    expect(locked.state.score).toBe(GATOS_PIECE_POINTS);
    expect(locked.state.pieces).toBe(1);
    expect(locked.state.active).not.toBeNull();
  });

  it("pontua linha, combo e tetris com os bônus documentados", () => {
    expect(GATOS_LINE_POINTS).toEqual([0, 100, 300, 500, 800]);
    const rng = createGatosRng(31);
    const base = startGatos(NOW, rng);

    // Uma linha: I vertical na coluna 0 com a linha de baixo quase completa.
    const oneLine = withActive(
      { ...base, board: bottomRowsFilledExceptFirstColumn(1) },
      0,
      1,
      0,
      0,
    );
    const single = hardDropGatos(oneLine, NOW + 100, rng);
    expect(single.events[0]).toMatchObject({ type: "lock", lines: 1, points: 110, combo: 1 });
    expect(single.events[1]).toMatchObject({ type: "clear", lines: 1, rows: [14] });
    expect(single.state.score).toBe(110);
    expect(single.state.lines).toBe(1);
    expect(single.state.combo).toBe(1);
    expect(single.state.bestCombo).toBe(1);
    expect(single.state.board.flat().filter((value) => value !== -1)).toHaveLength(3);

    // Duas linhas de uma vez: 10 + 300 = 310.
    const double = hardDropGatos(
      withActive({ ...base, board: bottomRowsFilledExceptFirstColumn(2) }, 0, 1, 0, 0),
      NOW + 200,
      rng,
    );
    expect(double.events[0]).toMatchObject({ lines: 2, points: 310, combo: 1 });
    expect(double.state.score).toBe(310);

    // Tetris (4 linhas): 10 + 800 = 810.
    const tetris = hardDropGatos(
      withActive({ ...base, board: bottomRowsFilledExceptFirstColumn(4) }, 0, 1, 0, 0),
      NOW + 300,
      rng,
    );
    expect(tetris.events[0]).toMatchObject({ lines: 4, points: 810, combo: 1 });
    expect(tetris.state.score).toBe(810);
    expect(tetris.state.lines).toBe(4);

    // Combo consecutivo: segunda limpeza seguida ganha +50.
    const secondBoard = bottomRowsFilledExceptFirstColumn(1);
    for (let x = 0; x < GATOS_COLS; x += 1) secondBoard[13]![x] = 1;
    for (let x = 0; x < GATOS_COLS; x += 1) if (x !== 0) secondBoard[14]![x] = 1;
    const first = hardDropGatos(
      withActive({ ...base, board: bottomRowsFilledExceptFirstColumn(1) }, 0, 1, 0, 0),
      NOW + 400,
      rng,
    );
    const comboBoard = first.state.board.map((row) => [...row]);
    for (let x = 1; x < GATOS_COLS; x += 1) comboBoard[14]![x] = 2;
    const combo = hardDropGatos(
      withActive({ ...first.state, board: comboBoard }, 0, 1, 0, 0),
      NOW + 500,
      rng,
    );
    expect(combo.events[0]).toMatchObject({ lines: 1, points: 160, combo: 2 });
    expect(combo.state.score).toBe(110 + 160);
    expect(combo.state.bestCombo).toBe(2);
  });

  it("fuga do topo custa erro, limpa a torre e a terceira encerra", () => {
    const rng = createGatosRng(41);
    let state = startGatos(NOW, rng);
    for (let mistake = 1; mistake <= GATOS_MAX_MISTAKES; mistake += 1) {
      const result = hardDropGatos(blockSpawn(state), NOW + mistake * 1_000, rng);
      expect(result.events.some((event) => event.type === "overflow")).toBe(true);
      const overflow = result.events.find((event) => event.type === "overflow");
      expect(overflow).toMatchObject({ type: "overflow", mistakes: mistake });
      expect(result.state.mistakes).toBe(mistake);
      if (mistake < GATOS_MAX_MISTAKES) {
        expect(result.state.status).toBe("playing");
        expect(result.state.board.flat().every((value) => value === -1)).toBe(true);
        expect(result.state.active).not.toBeNull();
        expect(result.events.some((event) => event.type === "finish")).toBe(false);
      } else {
        expect(result.state.status).toBe("finished");
        expect(result.state.finishReason).toBe("mistakes");
        expect(result.state.active).toBeNull();
        expect(result.events.at(-1)).toEqual({ type: "finish", reason: "mistakes" });
        expect(resultOfGatos(result.state)).toMatchObject({
          mistakes: GATOS_MAX_MISTAKES,
          durationMs: 3_000,
          finishReason: "mistakes",
        });
      }
      state = result.state;
    }
    expect(hardDropGatos(state, NOW + 9_000, rng).events).toEqual([]);
  });

  it("espelha a peça no eixo vertical mantendo o gato, com wall kick e trava espelhada", () => {
    const rng = createGatosRng(61);
    const base = startGatos(NOW, rng);
    const original = withActive(base, 3, 0, 3, 0, false);
    const mirrored = mirrorGatos(original);
    expect(mirrored.events).toEqual([{ type: "mirror" }]);
    expect(mirrored.state.active?.mirrored).toBe(true);
    expect(mirrored.state.active?.cat).toBe(3);
    expect(mirrored.state.active?.phrase).toBe(original.active?.phrase);
    expect(sortCells(gatosPieceCells(3, 0, true))).toEqual(sortCells(gatosPieceCells(4, 0, false)));
    const back = mirrorGatos(mirrored.state);
    expect(back.state.active?.mirrored).toBe(false);
    expect(sortCells(gatosPieceCells(3, 0, back.state.active!.mirrored))).toEqual(
      sortCells(gatosPieceCells(3, 0, false)),
    );

    // Espelhar em x=0 colocaria a célula (0,0) sobre o bloqueio; o wall kick joga para x=1.
    const blockedBoard = emptyBoard();
    blockedBoard[0]![0] = 1;
    const kicked = mirrorGatos({
      ...original,
      active: { ...original.active!, x: 0 },
      board: blockedBoard,
    });
    expect(kicked.events).toEqual([{ type: "mirror" }]);
    expect(kicked.state.active?.mirrored).toBe(true);
    expect(kicked.state.active?.x).toBe(1);

    // A peça espelhada trava com o desenho invertido: L vira J na coluna 3..5.
    const dropped = hardDropGatos(withActive(base, 3, 0, 3, 0, true), NOW + 100, rng);
    expect(dropped.events[0]).toMatchObject({ type: "lock", cat: 3, lines: 0 });
    expect(dropped.state.board[13]![3]).toBe(3);
    expect(dropped.state.board[13]![5]).toBe(-1);
    expect(dropped.state.board[14]![3]).toBe(3);
    expect(dropped.state.board[14]![4]).toBe(3);
    expect(dropped.state.board[14]![5]).toBe(3);
  });

  it("sorteia as 100 falas de cada gato sem repetir nenhuma antes de esgotar o baralho", () => {
    const rng = createGatosRng(71);
    let state = startGatos(NOW, rng);
    const seen = new Map<number, number[]>();
    for (let index = 0; index < 700; index += 1) {
      const active = state.active!;
      seen.set(active.cat, [...(seen.get(active.cat) ?? []), active.phrase]);
      state = hardDropGatos({ ...state, board: emptyBoard() }, NOW + index * 10, rng).state;
    }
    for (let cat = 0; cat < 7; cat += 1) {
      const phrases = seen.get(cat) ?? [];
      expect(phrases).toHaveLength(100);
      expect(new Set(phrases).size).toBe(100);
      expect([...phrases].sort((a, b) => a - b)).toEqual(
        Array.from({ length: 100 }, (_, index) => index),
      );
    }
    const again = createGatosRng(71);
    let replay = startGatos(NOW, again);
    const firstPhrases: number[] = [];
    for (let index = 0; index < 20; index += 1) {
      firstPhrases.push(replay.active!.phrase);
      replay = hardDropGatos({ ...replay, board: emptyBoard() }, NOW + index * 10, again).state;
    }
    const replayAgain = createGatosRng(71);
    let second = startGatos(NOW, replayAgain);
    const secondPhrases: number[] = [];
    for (let index = 0; index < 20; index += 1) {
      secondPhrases.push(second.active!.phrase);
      second = hardDropGatos(
        { ...second, board: emptyBoard() },
        NOW + index * 10,
        replayAgain,
      ).state;
    }
    expect(firstPhrases).toEqual(secondPhrases);
  });

  it("respeita limite de tempo, encerramento manual, idle e teto de placar", () => {
    const rng = createGatosRng(51);
    const idle = idleGatos();
    expect(moveGatos(idle, 1).events).toEqual([]);
    expect(rotateGatos(idle).events).toEqual([]);
    expect(hardDropGatos(idle, NOW, rng).events).toEqual([]);
    expect(tickGatos(idle, NOW + 99_999, rng).state).toBe(idle);
    expect(finishGatos(idle, NOW).events).toEqual([]);

    const playing = startGatos(NOW, rng);
    const manual = finishGatos(playing, NOW + 4_000);
    expect(manual.events).toEqual([{ type: "finish", reason: "manual" }]);
    expect(resultOfGatos(manual.state)).toMatchObject({
      durationMs: 4_000,
      finishReason: "manual",
    });
    expect(finishGatos(manual.state, NOW + 5_000).events).toEqual([]);

    const timed = tickGatos(playing, NOW + GATOS_MAX_DURATION_MS, rng);
    expect(timed.events).toEqual([{ type: "finish", reason: "time" }]);
    expect(timed.state.status).toBe("finished");
    expect(resultOfGatos(timed.state)).toMatchObject({
      durationMs: GATOS_MAX_DURATION_MS,
      finishReason: "time",
    });

    const capped = hardDropGatos(
      withActive({ ...startGatos(NOW, rng), score: GATOS_MAX_SCORE - 5 }, 1, 0, 0, 0),
      NOW + 6_000,
      rng,
    );
    expect(capped.state.score).toBe(GATOS_MAX_SCORE);
  });
});
