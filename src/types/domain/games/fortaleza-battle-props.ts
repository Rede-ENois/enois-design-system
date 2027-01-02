import type { FortalezaActionKey } from "./fortaleza-action-key.js";
import type { FortalezaEspecializacaoId } from "./fortaleza-especializacao-id.js";
import type { FortalezaMapa } from "./fortaleza-mapa.js";
import type { FortalezaPartida } from "./fortaleza-partida.js";
import type { FortalezaSoundName } from "./fortaleza-sound-name.js";
import type { FortalezaTorreId } from "./fortaleza-torre-id.js";

/** Props do campo de batalha (tabuleiro, paleta, torre selecionada e onda). */
export type FortalezaBattleProps = {
  mapa: FortalezaMapa;
  partida: FortalezaPartida;
  pendingAction: FortalezaActionKey | null;
  onBuild: (tipo: FortalezaTorreId, x: number, y: number) => void;
  onUpgrade: (torreId: number) => void;
  onSpecialize: (torreId: number, espec: FortalezaEspecializacaoId) => void;
  onSell: (torreId: number) => void;
  onStartWave: () => void;
  onAbandon: () => void;
  onSound: (name: FortalezaSoundName) => void;
};
