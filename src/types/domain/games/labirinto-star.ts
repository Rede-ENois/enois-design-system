/** Estrela coletável do Labirinto, presa a uma célula lógica do tabuleiro. */
export type LabirintoStar = {
  id: number;
  col: number;
  row: number;
  collected: boolean;
};
