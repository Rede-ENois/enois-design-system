import type { TavernaFuncionario } from "./taverna-funcionario.js";
import type { TavernaMelhoria } from "./taverna-melhoria.js";

/** Props da cena 2D da taverna: mobília e equipe mudam com melhorias e contratações. */
export type TavernaSceneProps = {
  melhorias: TavernaMelhoria[];
  funcionarios: TavernaFuncionario[];
  reputacao: number;
};
