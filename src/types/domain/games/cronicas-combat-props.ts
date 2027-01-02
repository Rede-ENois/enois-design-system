import type { CronicasAcao } from "./cronicas-acao.js";
import type { CronicasActionKey } from "./cronicas-action-key.js";
import type { CronicasClasseId } from "./cronicas-classe-id.js";
import type { CronicasEvento } from "./cronicas-evento.js";
import type { CronicasExpedicao } from "./cronicas-expedicao.js";
import type { CronicasHabilidade } from "./cronicas-habilidade.js";
import type { CronicasItemId } from "./cronicas-item-id.js";
import type { CronicasItemInventario } from "./cronicas-item-inventario.js";
import type { CronicasSoundName } from "./cronicas-sound-name.js";
import type { CronicasVeneno } from "./cronicas-veneno.js";

/** Props do painel de combate por turnos. */
export type CronicasCombatProps = {
  expedicao: CronicasExpedicao;
  classe: CronicasClasseId | null;
  heroiHp: number;
  heroiHpMax: number;
  veneno: CronicasVeneno | null;
  mp: number;
  habilidade: CronicasHabilidade | null;
  consumiveis: CronicasItemInventario[];
  log: CronicasEvento[];
  pendingAction: CronicasActionKey | null;
  onAction: (acao: CronicasAcao, itemId?: CronicasItemId) => void;
  onSound: (name: CronicasSoundName) => void;
};
