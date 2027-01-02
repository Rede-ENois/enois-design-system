import type { MinaMarco } from "./mina-marco.js";
import type { MinaMelhoria } from "./mina-melhoria.js";

/** Snapshot oficial da Mina Infinita devolvido pelo servidor. */
export type MinaState = {
  game: "mina";
  version: number;
  servidorEm: number;
  ultimaSincronizacao: number;
  minerio: number;
  minerioPorHora: number;
  cristais: number;
  profundidade: number;
  profundidadeMax: number;
  poderPorClique: number;
  bonusPercentual: number;
  producaoLimitadaOffline: boolean;
  chefeHp: number;
  chefeMaxHp: number;
  melhorias: MinaMelhoria[];
  reliquias: string[];
  marcos: MinaMarco[];
};
