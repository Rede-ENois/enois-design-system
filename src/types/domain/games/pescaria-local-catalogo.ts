import type { PescariaLocalId } from "./pescaria-local-id.js";
import type { PescariaPeixeId } from "./pescaria-peixe-id.js";

/** Local de pesca do catálogo local (nível exigido e espécies). */
export type PescariaLocalCatalogo = {
  id: PescariaLocalId;
  nivelRequerido: number;
  especies: readonly PescariaPeixeId[];
};
