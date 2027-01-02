import type { TavernaFuncionario } from "./taverna-funcionario.js";
import type { TavernaMelhoria } from "./taverna-melhoria.js";
import type { TavernaObjetivo } from "./taverna-objetivo.js";
import type { TavernaReceita } from "./taverna-receita.js";

/** Snapshot oficial da Taverna Idle devolvido pelo servidor. */
export type TavernaState = {
  game: "taverna";
  version: number;
  servidorEm: number;
  ultimaSincronizacao: number;
  moedas: number;
  moedasPorHora: number;
  reputacao: number;
  reputacaoPorHora: number;
  producaoLimitadaOffline: boolean;
  melhorias: TavernaMelhoria[];
  funcionarios: TavernaFuncionario[];
  receitas: TavernaReceita[];
  dia: string;
  objetivos: TavernaObjetivo[];
};
