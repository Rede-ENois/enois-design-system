import type { PescariaDesfecho } from "./pescaria-desfecho.js";
import type { PescariaPeixeId } from "./pescaria-peixe-id.js";
import type { PescariaQualidade } from "./pescaria-qualidade.js";
import type { PescariaRaridade } from "./pescaria-raridade.js";

/** Resultado do último lance encerrado (captura ou fuga). */
export type PescariaUltimoResultado = {
  desfecho: PescariaDesfecho;
  peixeId: PescariaPeixeId | null;
  raridade: PescariaRaridade | null;
  tamanhoCm: number | null;
  qualidade: PescariaQualidade | null;
  valorMf: number | null;
  conchas: number | null;
  xp: number | null;
  recorde: boolean;
  novoNoLivro: boolean;
  desafio: boolean;
};
