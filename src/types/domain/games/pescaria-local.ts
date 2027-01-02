import type { PescariaLocalId } from "./pescaria-local-id.js";
import type { PescariaPeixeId } from "./pescaria-peixe-id.js";

/** Local de pesca com desbloqueio e espécies que aparecem nele. */
export type PescariaLocal = {
  id: PescariaLocalId;
  nivelRequerido: number;
  desbloqueado: boolean;
  especies: PescariaPeixeId[];
};
