import type { CronicasItemId } from "./cronicas-item-id.js";

/** Uma pilha de itens no inventário ou nos materiais de uma receita. */
export type CronicasItemInventario = { id: CronicasItemId; qtd: number };
