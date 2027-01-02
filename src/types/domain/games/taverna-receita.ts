import type { TavernaReceitaId } from "./taverna-receita-id.js";

/** Receita derivada do nível da cozinha (bônus percentual de produção). */
export type TavernaReceita = {
  id: TavernaReceitaId;
  desbloqueada: boolean;
  requisitoCozinha: number;
  bonusProducaoPercentual: number;
};
