import type { CronicasActionKey } from "./cronicas-action-key.js";
import type { CronicasClasseId } from "./cronicas-classe-id.js";
import type { CronicasInimigo } from "./cronicas-inimigo.js";
import type { CronicasZonaId } from "./cronicas-zona-id.js";

/** Props do palco 2D do combate das Crônicas: herói e inimigo com vida sobre o cenário da zona. */
export type CronicasCombatSceneProps = {
  zona: CronicasZonaId;
  classe: CronicasClasseId | null;
  inimigo: CronicasInimigo;
  chefe: boolean;
  heroiHp: number;
  heroiHpMax: number;
  pendingAction: CronicasActionKey | null;
};
