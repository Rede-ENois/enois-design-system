import type { FortalezaActionKey } from "./fortaleza-action-key.js";
import type { FortalezaConquistaId } from "./fortaleza-conquista-id.js";
import type { FortalezaDificuldadeId } from "./fortaleza-dificuldade-id.js";
import type { FortalezaMapaId } from "./fortaleza-mapa-id.js";
import type { FortalezaRanking } from "./fortaleza-ranking.js";
import type { FortalezaSoundName } from "./fortaleza-sound-name.js";
import type { FortalezaState } from "./fortaleza-state.js";

/** Props do lobby (mapas/dificuldade, desafio diário, conquistas e ranking). */
export type FortalezaLobbyProps = {
  state: FortalezaState;
  pendingAction: FortalezaActionKey | null;
  onStart: (mapa: FortalezaMapaId, dificuldade: FortalezaDificuldadeId) => void;
  onStartChallenge: (entradaFaiscas: 0 | 1) => void;
  onClaimAchievement: (id: FortalezaConquistaId) => void;
  onClaimChallenge: () => void;
  onSound: (name: FortalezaSoundName) => void;
  ranking?: FortalezaRanking | null;
  rankingLoading?: boolean;
  onRankingSelect?: (mapa: FortalezaMapaId, dificuldade: FortalezaDificuldadeId) => void;
};
