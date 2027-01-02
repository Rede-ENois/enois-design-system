import type { PescariaLocalId } from "./pescaria-local-id.js";
import type { PescariaPeixeId } from "./pescaria-peixe-id.js";
import type { PescariaRaridade } from "./pescaria-raridade.js";

/** Espécie do catálogo local (espelha PescariaCatalogo do backend para a UI). */
export type PescariaPeixeCatalogo = {
  id: PescariaPeixeId;
  localId: PescariaLocalId;
  raridade: PescariaRaridade;
  forca: number;
  tamanhoMinCm: number;
  tamanhoMaxCm: number;
  xp: number;
  conchas: number;
  valorBaseMf: number;
  pontosBase: number;
};
