import type { FortalezaCelula } from "./fortaleza-celula.js";
import type { FortalezaMapaId } from "./fortaleza-mapa-id.js";

/** Mapa com metadados e o caminho que os inimigos percorrem. */
export type FortalezaMapa = {
  id: FortalezaMapaId;
  ondas: number;
  vidaBase: number;
  ouroBase: number;
  colunas: number;
  linhas: number;
  caminho: FortalezaCelula[];
};
