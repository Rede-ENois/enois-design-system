import type { TavernaMelhoriaId } from "./taverna-melhoria-id.js";

/** Uma linha de melhoria como o servidor devolve no snapshot da taverna. */
export type TavernaMelhoria = {
  id: TavernaMelhoriaId;
  nivel: number;
  nivelMax: number;
  /** Custo em moedas da taverna para o próximo nível; nulo no nível máximo. */
  proximoCusto: number | null;
  producaoPorHora: number;
};
