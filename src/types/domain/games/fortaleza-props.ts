import type { FortalezaActionKey } from "./fortaleza-action-key.js";
import type { FortalezaConquistaId } from "./fortaleza-conquista-id.js";
import type { FortalezaDificuldadeId } from "./fortaleza-dificuldade-id.js";
import type { FortalezaEspecializacaoId } from "./fortaleza-especializacao-id.js";
import type { FortalezaMapaId } from "./fortaleza-mapa-id.js";
import type { FortalezaRanking } from "./fortaleza-ranking.js";
import type { FortalezaRelatorio } from "./fortaleza-relatorio.js";
import type { FortalezaState } from "./fortaleza-state.js";
import type { FortalezaTorreId } from "./fortaleza-torre-id.js";

/** Props da view da Última Fortaleza; todo texto vem de useMessages().fortaleza. */
export type FortalezaProps = {
  loading: boolean;
  loadError: boolean;
  onRetryLoad: () => void;
  state?: FortalezaState | null;
  pendingAction?: FortalezaActionKey | null;
  actionError?: string | null;
  soundEnabled?: boolean;
  onToggleSound?: () => void;
  backHref?: string;
  walletHref?: string;
  walletLabel?: string | null;
  report?: FortalezaRelatorio | null;
  ranking?: FortalezaRanking | null;
  rankingLoading?: boolean;
  onRankingSelect?: (mapa: FortalezaMapaId, dificuldade: FortalezaDificuldadeId) => void;
  onStart: (mapa: FortalezaMapaId, dificuldade: FortalezaDificuldadeId) => void;
  onStartChallenge: (entradaFaiscas: 0 | 1) => void;
  onBuild: (tipo: FortalezaTorreId, x: number, y: number) => void;
  onUpgrade: (torreId: number) => void;
  onSpecialize: (torreId: number, espec: FortalezaEspecializacaoId) => void;
  onSell: (torreId: number) => void;
  onStartWave: () => void;
  onAbandon: () => void;
  onClaimAchievement: (id: FortalezaConquistaId) => void;
  onClaimChallenge: () => void;
};
