import type { PescariaPeixeId } from "./pescaria-peixe-id.js";

/** Registro do livro do colecionador para uma espécie. */
export type PescariaLivroItem = {
  peixeId: PescariaPeixeId;
  capturado: boolean;
  quantidade: number;
  maiorCm: number;
  primeiraEm: number | null;
};
