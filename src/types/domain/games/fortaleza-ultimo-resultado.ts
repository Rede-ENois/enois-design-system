import type { FortalezaDificuldadeId } from "./fortaleza-dificuldade-id.js";
import type { FortalezaMapaId } from "./fortaleza-mapa-id.js";
import type { FortalezaModo } from "./fortaleza-modo.js";

/** Resultado da última partida encerrada (vitória ou derrota). */
export type FortalezaUltimoResultado = {
  mapa: FortalezaMapaId;
  dificuldade: FortalezaDificuldadeId;
  modo: FortalezaModo;
  pontuacao: number;
  ondas: number;
  ondasTotais: number;
  vida: number;
  vitoria: boolean;
  recorde: boolean;
};
