import type { FortalezaEspecInfo } from "./fortaleza-espec-info.js";
import type { FortalezaTipoDano } from "./fortaleza-tipo-dano.js";
import type { FortalezaTorreId } from "./fortaleza-torre-id.js";

/** Dados de catálogo de uma torre para a paleta de construção. */
export type FortalezaTorreCatalogo = {
  id: FortalezaTorreId;
  custo: number;
  tipoDano: FortalezaTipoDano;
  especializacoes: FortalezaEspecInfo[];
};
