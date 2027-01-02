import type { FortalezaConquistaId } from "./fortaleza-conquista-id.js";
import type { FortalezaDificuldadeId } from "./fortaleza-dificuldade-id.js";
import type { FortalezaMapaId } from "./fortaleza-mapa-id.js";
import type { FortalezaTorreId } from "./fortaleza-torre-id.js";

/** Chave da ação em andamento, para a view desabilitar só o botão certo. */
export type FortalezaActionKey =
  | `iniciar:${FortalezaMapaId}:${FortalezaDificuldadeId}`
  | "desafio"
  | `construir:${FortalezaTorreId}`
  | `melhorar:${number}`
  | `especializar:${number}`
  | `vender:${number}`
  | "onda"
  | "abandonar"
  | `conquista:${FortalezaConquistaId}`
  | "desafio-resgatar";
