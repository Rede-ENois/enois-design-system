import type { FortalezaConquistaId } from "./fortaleza-conquista-id.js";

/** Conquista de campanha com prêmio em fagulhas (mf) e estado de resgate. */
export type FortalezaConquista = {
  id: FortalezaConquistaId;
  recompensaMf: number;
  alcancada: boolean;
  resgatada: boolean;
};
