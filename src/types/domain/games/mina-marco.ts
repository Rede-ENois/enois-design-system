import type { MinaMarcoId } from "./mina-marco-id.js";

/** Marco de profundidade com recompensa em milésimos de Faísca. */
export type MinaMarco = {
  id: MinaMarcoId;
  profundidade: number;
  recompensaMf: number;
  alcancado: boolean;
  resgatado: boolean;
};
