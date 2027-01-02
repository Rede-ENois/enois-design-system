import type { PescariaPeixeId } from "./pescaria-peixe-id.js";
import type { PescariaRaridade } from "./pescaria-raridade.js";

/** Peixe fisgado, revelado no lance ativo. */
export type PescariaLancePeixe = {
  id: PescariaPeixeId;
  raridade: PescariaRaridade;
  tamanhoCm: number;
  forca: number;
};
