import type { FortalezaEvento } from "./fortaleza-evento.js";

/** Relatório de uma onda simulada pelo servidor. */
export type FortalezaRelatorio = {
  onda: number;
  abates: number;
  vazamentos: number;
  ouroGanho: number;
  pontuacaoGanha: number;
  danoTotal: number;
  curas: number;
  invocacoes: number;
  vidaRestante: number;
  ondaConcluida: boolean;
  vitoria: boolean;
  derrota: boolean;
  eventos: FortalezaEvento[];
};
