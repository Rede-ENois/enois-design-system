import type { CronicasComportamento } from "./cronicas-comportamento.js";
import type { CronicasInimigoId } from "./cronicas-inimigo-id.js";
import type { CronicasIntencao } from "./cronicas-intencao.js";

/** Inimigo atual do encontro com vida, intenção e marcas de comportamento. */
export type CronicasInimigo = {
  id: CronicasInimigoId;
  hp: number;
  hpMax: number;
  ataque: number;
  defesa: number;
  comportamento: CronicasComportamento;
  intencao: CronicasIntencao;
  turno: number;
  enfurecido: boolean;
  esquivo: boolean;
};
