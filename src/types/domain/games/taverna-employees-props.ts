import type { TavernaFuncionarioId } from "./taverna-funcionario-id.js";
import type { TavernaFuncionario } from "./taverna-funcionario.js";
import type { TavernaMelhoria } from "./taverna-melhoria.js";
import type { TavernaSoundName } from "./taverna-sound-name.js";

/** Seção de funcionários da taverna. */
export type TavernaEmployeesProps = {
  funcionarios: TavernaFuncionario[];
  melhorias: TavernaMelhoria[];
  moedas: number;
  pendingAction: string | null;
  onHire: (id: TavernaFuncionarioId) => void;
  onSound: (name: TavernaSoundName) => void;
};
