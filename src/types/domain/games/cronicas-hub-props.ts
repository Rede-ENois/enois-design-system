import type { CronicasActionKey } from "./cronicas-action-key.js";
import type { CronicasConquistaId } from "./cronicas-conquista-id.js";
import type { CronicasItemId } from "./cronicas-item-id.js";
import type { CronicasMissaoId } from "./cronicas-missao-id.js";
import type { CronicasReceitaId } from "./cronicas-receita-id.js";
import type { CronicasSlotId } from "./cronicas-slot-id.js";
import type { CronicasSoundName } from "./cronicas-sound-name.js";
import type { CronicasState } from "./cronicas-state.js";
import type { CronicasZonaId } from "./cronicas-zona-id.js";

/** Props das seções do acampamento (zonas, missões, conquistas, diária, inventário, forja e loja). */
export type CronicasHubProps = {
  state: CronicasState;
  pendingAction: CronicasActionKey | null;
  onStartExpedition: (zona: CronicasZonaId, apostaOuro: number) => void;
  onRest: () => void;
  onEquip: (itemId: CronicasItemId) => void;
  onUnequip: (slot: CronicasSlotId) => void;
  onBuy: (itemId: CronicasItemId) => void;
  onCraft: (receitaId: CronicasReceitaId) => void;
  onClaimMission: (missaoId: CronicasMissaoId) => void;
  onClaimAchievement: (conquistaId: CronicasConquistaId) => void;
  onClaimDaily: () => void;
  onSound: (name: CronicasSoundName) => void;
};
