import type { FortalezaEspecializacaoId } from "./fortaleza-especializacao-id.js";
import type { FortalezaTipoDano } from "./fortaleza-tipo-dano.js";
import type { FortalezaTorreId } from "./fortaleza-torre-id.js";

/** Torre construída na partida com custos e estatísticas derivadas pelo servidor. */
export type FortalezaTorre = {
  id: number;
  tipo: FortalezaTorreId;
  x: number;
  y: number;
  nivel: number;
  nivelMax: number;
  especializacao: FortalezaEspecializacaoId | null;
  custoMelhoria: number | null;
  custoEspecializacao: number | null;
  especializacoesDisponiveis: FortalezaEspecializacaoId[];
  dano: number;
  tipoDano: FortalezaTipoDano;
  cadenciaTicks: number;
  alcance: number;
  areaRaio: number;
  slowPercent: number;
  bonusDanoPercent: number;
  bonusCadenciaPercent: number;
  vendaValor: number;
};
