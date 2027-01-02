import type { MinaMarcoId } from "./mina-marco-id.js";
import type { MinaMelhoriaId } from "./mina-melhoria-id.js";

/** Chave da ação em andamento, para a view desabilitar só o botão certo. */
export type MinaActionKey =
  "minerar" | "golpear" | "escavar" | `melhorar:${MinaMelhoriaId}` | `resgatar:${MinaMarcoId}`;
