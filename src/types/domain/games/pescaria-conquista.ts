import type { PescariaConquistaId } from "./pescaria-conquista-id.js";

/** Conquista do livro com recompensa em Faíscas e estado de resgate. */
export type PescariaConquista = {
  id: PescariaConquistaId;
  recompensaMf: number;
  alcancada: boolean;
  resgatada: boolean;
};
