import type { PescariaEquipamentoCategoria } from "./pescaria-equipamento-categoria.js";
import type { PescariaEquipamentoId } from "./pescaria-equipamento-id.js";

/** Equipamento do catálogo com posse, preço em conchas e efeito. */
export type PescariaEquipamento = {
  id: PescariaEquipamentoId;
  categoria: PescariaEquipamentoCategoria;
  tier: number;
  custoConchas: number;
  owned: boolean;
  percentual: number;
  vazioPermille: number;
};
