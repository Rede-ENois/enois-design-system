import type { CronicasAcao } from "./cronicas-acao.js";
import type { CronicasActionKey } from "./cronicas-action-key.js";
import type { CronicasAtributoId } from "./cronicas-atributo-id.js";
import type { CronicasClasseId } from "./cronicas-classe-id.js";
import type { CronicasConquistaId } from "./cronicas-conquista-id.js";
import type { CronicasItemId } from "./cronicas-item-id.js";
import type { CronicasMissaoId } from "./cronicas-missao-id.js";
import type { CronicasReceitaId } from "./cronicas-receita-id.js";
import type { CronicasSlotId } from "./cronicas-slot-id.js";
import type { CronicasState } from "./cronicas-state.js";
import type { CronicasZonaId } from "./cronicas-zona-id.js";

/** Props da view das Crônicas de Énóis; todo texto vem de useMessages().cronicas. */
export type CronicasProps = {
  loading: boolean;
  loadError: boolean;
  onRetryLoad: () => void;
  state?: CronicasState | null;
  pendingAction?: CronicasActionKey | null;
  actionError?: string | null;
  soundEnabled?: boolean;
  onToggleSound?: () => void;
  backHref?: string;
  walletHref?: string;
  walletLabel?: string | null;
  onStart: (classe: CronicasClasseId) => void;
  onSpendAttribute: (atributo: CronicasAtributoId) => void;
  onStartExpedition: (zona: CronicasZonaId, apostaOuro: number) => void;
  onAction: (acao: CronicasAcao, itemId?: CronicasItemId) => void;
  onRest: () => void;
  onEquip: (itemId: CronicasItemId) => void;
  onUnequip: (slot: CronicasSlotId) => void;
  onBuy: (itemId: CronicasItemId) => void;
  onCraft: (receitaId: CronicasReceitaId) => void;
  onClaimMission: (missaoId: CronicasMissaoId) => void;
  onClaimAchievement: (conquistaId: CronicasConquistaId) => void;
  onClaimDaily: () => void;
};
