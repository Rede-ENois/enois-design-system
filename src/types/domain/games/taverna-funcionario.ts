import type { TavernaFuncionarioId } from "./taverna-funcionario-id.js";
import type { TavernaMelhoriaId } from "./taverna-melhoria-id.js";

/** Funcionário e seus bônus; requisito aponta melhoria + nível quando houver. */
export type TavernaFuncionario = {
  id: TavernaFuncionarioId;
  contratado: boolean;
  custo: number;
  requisitoMelhoria: TavernaMelhoriaId | null;
  requisitoNivel: number | null;
  bonusProducaoPercentual: number;
  bonusReputacaoPorHora: number;
};
