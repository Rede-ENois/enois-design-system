import type { TavernaFuncionarioId } from "./taverna-funcionario-id.js";
import type { TavernaMelhoriaId } from "./taverna-melhoria-id.js";
import type { TavernaObjetivoId } from "./taverna-objetivo-id.js";

/** Chave da ação em andamento, para a view desabilitar só o botão certo. */
export type TavernaActionKey =
  | `melhorar:${TavernaMelhoriaId}`
  | `contratar:${TavernaFuncionarioId}`
  | `resgatar:${TavernaObjetivoId}`;
