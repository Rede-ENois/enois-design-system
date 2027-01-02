import type { PescariaPeixeId } from "./pescaria-peixe-id.js";
import type { PescariaQualidade } from "./pescaria-qualidade.js";
import type { PescariaRaridade } from "./pescaria-raridade.js";

/** Captura guardada no saco, pronta para vender por Faíscas. */
export type PescariaCaptura = {
  id: number;
  peixeId: PescariaPeixeId;
  raridade: PescariaRaridade;
  tamanhoCm: number;
  qualidade: PescariaQualidade;
  valorMf: number;
  conchas: number;
  xp: number;
  capturadoEm: number;
  desafio: boolean;
};
