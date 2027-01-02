import type { CronicasAcao } from "./cronicas-acao.js";
import type { CronicasAtributoId } from "./cronicas-atributo-id.js";
import type { CronicasClasseId } from "./cronicas-classe-id.js";
import type { CronicasConquistaId } from "./cronicas-conquista-id.js";
import type { CronicasItemId } from "./cronicas-item-id.js";
import type { CronicasMissaoId } from "./cronicas-missao-id.js";
import type { CronicasReceitaId } from "./cronicas-receita-id.js";
import type { CronicasSlotId } from "./cronicas-slot-id.js";
import type { CronicasZonaId } from "./cronicas-zona-id.js";

/** Chave da ação em andamento, para a view desabilitar só o botão certo. */
export type CronicasActionKey =
  | `iniciar:${CronicasClasseId}`
  | `atributo:${CronicasAtributoId}`
  | `expedicao:${CronicasZonaId}`
  | `acao:${CronicasAcao}`
  | `acao:item:${CronicasItemId}`
  | "descansar"
  | `equipar:${CronicasItemId}`
  | `desequipar:${CronicasSlotId}`
  | `comprar:${CronicasItemId}`
  | `forjar:${CronicasReceitaId}`
  | `missao:${CronicasMissaoId}`
  | `conquista:${CronicasConquistaId}`
  | "diaria";
