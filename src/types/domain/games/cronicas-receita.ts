import type { CronicasItemId } from "./cronicas-item-id.js";
import type { CronicasItemInventario } from "./cronicas-item-inventario.js";
import type { CronicasReceitaId } from "./cronicas-receita-id.js";

/** Receita de forja: item produzido, custo em ouro e materiais exigidos. */
export type CronicasReceita = {
  id: CronicasReceitaId;
  itemId: CronicasItemId;
  ouro: number;
  materiais: CronicasItemInventario[];
  disponivel: boolean;
};
