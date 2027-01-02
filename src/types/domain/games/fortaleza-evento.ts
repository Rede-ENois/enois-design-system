import type { FortalezaEventoTipo } from "./fortaleza-evento-tipo.js";

/** Evento do relatório de onda (tick de 100 ms, tipo, ref do inimigo e valor). */
export type FortalezaEvento = {
  tick: number;
  tipo: FortalezaEventoTipo;
  ref: string;
  valor: number;
};
