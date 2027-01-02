import type { TavernaObjetivoId } from "./taverna-objetivo-id.js";

/** Objetivo diário com progresso contra o alvo e recompensa em milésimos de Faísca. */
export type TavernaObjetivo = {
  id: TavernaObjetivoId;
  progresso: number;
  alvo: number;
  recompensaMf: number;
  concluido: boolean;
  resgatado: boolean;
};
