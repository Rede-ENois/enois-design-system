import type { TavernaObjetivo } from "./taverna-objetivo.js";

/** Prévia local do tick desde o último snapshot (só para exibição; o servidor confirma). */
export type TavernaPreview = {
  moedas: number;
  reputacao: number;
  ganhoMoedas: number;
  ganhoReputacao: number;
  objetivos: TavernaObjetivo[];
};
