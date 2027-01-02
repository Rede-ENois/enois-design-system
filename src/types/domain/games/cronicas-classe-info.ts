import type { CronicasAtributos } from "./cronicas-atributos.js";
import type { CronicasClasseId } from "./cronicas-classe-id.js";
import type { CronicasHabilidadeId } from "./cronicas-habilidade-id.js";

/** Atributos-base, habilidade e custo de mana de uma classe. */
export type CronicasClasseInfo = {
  id: CronicasClasseId;
  atributos: CronicasAtributos;
  habilidadeId: CronicasHabilidadeId;
  custoMp: number;
};
