import type { PescariaConquistaId } from "./pescaria-conquista-id.js";
import type { PescariaEquipamentoId } from "./pescaria-equipamento-id.js";

/** Chave da ação em andamento, para a view desabilitar só o botão certo. */
export type PescariaActionKey =
  | "arremessar"
  | "fisgar"
  | "recolher"
  | "abandonar"
  | "desafio"
  | "desafio-resgatar"
  | `comprar:${PescariaEquipamentoId}`
  | `vender:${number}`
  | `conquista:${PescariaConquistaId}`;
