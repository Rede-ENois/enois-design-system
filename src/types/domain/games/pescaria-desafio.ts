import type { PescariaLocalId } from "./pescaria-local-id.js";
import type { PescariaPeixeId } from "./pescaria-peixe-id.js";

/** Expedição diária do peixe lendário com entrada opcional em Faíscas. */
export type PescariaDesafio = {
  dia: string;
  localId: PescariaLocalId;
  alvoId: PescariaPeixeId;
  tentativasMax: number;
  entradaMf: number;
  premioMf: number;
  entradaPaga: boolean;
  venceu: boolean;
  resgatado: boolean;
  ativo: boolean;
  tentativasRestantes: number;
};
