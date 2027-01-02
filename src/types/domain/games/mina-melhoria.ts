import type { MinaMelhoriaId } from "./mina-melhoria-id.js";

/** Uma linha de melhoria da mina como o servidor devolve. */
export type MinaMelhoria = {
  id: MinaMelhoriaId;
  nivel: number;
  nivelMax: number;
  proximoCusto: number | null;
  usaCristais: boolean;
  desbloqueada: boolean;
  requisitoProfundidade: number;
  producaoPorHora: number;
};
