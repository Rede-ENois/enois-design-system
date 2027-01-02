import type { CronicasItemId } from "./cronicas-item-id.js";
import type { CronicasMissaoId } from "./cronicas-missao-id.js";
import type { CronicasMissaoTipo } from "./cronicas-missao-tipo.js";

/** Missão com progresso, recompensa em ouro e item opcional. */
export type CronicasMissao = {
  id: CronicasMissaoId;
  tipo: CronicasMissaoTipo;
  progresso: number;
  alvo: number;
  concluida: boolean;
  resgatada: boolean;
  recompensaOuro: number;
  recompensaItemId: CronicasItemId | null;
  recompensaItemQtd: number;
};
