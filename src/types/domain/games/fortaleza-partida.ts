import type { FortalezaDificuldadeId } from "./fortaleza-dificuldade-id.js";
import type { FortalezaMapaId } from "./fortaleza-mapa-id.js";
import type { FortalezaModo } from "./fortaleza-modo.js";
import type { FortalezaTorre } from "./fortaleza-torre.js";

/** Partida ativa: recursos, onda concluída, pontuação e torres no tabuleiro. */
export type FortalezaPartida = {
  mapa: FortalezaMapaId;
  dificuldade: FortalezaDificuldadeId;
  modo: FortalezaModo;
  vida: number;
  vidaMax: number;
  ouro: number;
  onda: number;
  ondasTotais: number;
  proximaOnda: number;
  pontuacao: number;
  torres: FortalezaTorre[];
  entradaPaga: boolean;
};
