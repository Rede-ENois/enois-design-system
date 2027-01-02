import type { FortalezaDificuldadeId } from "./fortaleza-dificuldade-id.js";
import type { FortalezaMapaId } from "./fortaleza-mapa-id.js";

/** Desafio diário: condições, entrada opcional em Faíscas e prêmio. */
export type FortalezaDesafio = {
  dia: string;
  mapa: FortalezaMapaId;
  dificuldade: FortalezaDificuldadeId;
  ondas: number;
  entradaMf: number;
  premioMf: number;
  entradaPaga: boolean;
  venceu: boolean;
  resgatado: boolean;
};
