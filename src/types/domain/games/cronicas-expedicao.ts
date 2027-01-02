import type { CronicasInimigo } from "./cronicas-inimigo.js";
import type { CronicasZonaId } from "./cronicas-zona-id.js";

/** Expedição em andamento: zona, passo (1..3 monstro, 4 chefe), aposta e inimigo atual. */
export type CronicasExpedicao = {
  zona: CronicasZonaId;
  passo: number;
  totalPassos: number;
  chefe: boolean;
  apostaOuro: number;
  inimigo: CronicasInimigo;
};
