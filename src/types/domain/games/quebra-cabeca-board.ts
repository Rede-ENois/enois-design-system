import type { QuebraCabecaSize } from "./quebra-cabeca-size.js";

/** Tabuleiro gerado para um quadro: peças em ordem de leitura (0 é o espaço vazio) e limite de jogadas. */
export type QuebraCabecaBoard = {
  size: QuebraCabecaSize;
  tiles: number[];
  empty: number;
  moveLimit: number;
};
