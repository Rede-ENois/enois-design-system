import type { CronicasInimigoId } from "./cronicas-inimigo-id.js";
import type { CronicasZonaId } from "./cronicas-zona-id.js";

/** Estado de uma zona: bloqueio pelo chefe anterior, progresso e chefe da zona. */
export type CronicasZona = {
  id: CronicasZonaId;
  desbloqueada: boolean;
  chefeDerrotado: boolean;
  requisitoChefeId: CronicasInimigoId | null;
  chefeId: CronicasInimigoId;
};
