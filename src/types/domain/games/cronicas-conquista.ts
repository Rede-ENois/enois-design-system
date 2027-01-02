import type { CronicasConquistaId } from "./cronicas-conquista-id.js";

/** Conquista com prêmio em fagulhas (mf) e estado de resgate. */
export type CronicasConquista = {
  id: CronicasConquistaId;
  recompensaMf: number;
  alcancada: boolean;
  resgatada: boolean;
};
