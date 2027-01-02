import type { PescariaActionKey } from "./pescaria-action-key.js";
import type { PescariaConquistaId } from "./pescaria-conquista-id.js";
import type { PescariaEquipamentoId } from "./pescaria-equipamento-id.js";
import type { PescariaLocalId } from "./pescaria-local-id.js";
import type { PescariaRanking } from "./pescaria-ranking.js";
import type { PescariaSoundName } from "./pescaria-sound-name.js";
import type { PescariaState } from "./pescaria-state.js";

/** Props compartilhadas pelo palco e pelos painéis da Pescaria de Bolso. */
export type PescariaPainelProps = {
  state: PescariaState;
  pendingAction?: PescariaActionKey | null;
  onSound?: (name: PescariaSoundName) => void;
  onArremessar: (
    localId: PescariaLocalId,
    varaId: PescariaEquipamentoId,
    linhaId: PescariaEquipamentoId,
    iscaId: PescariaEquipamentoId,
  ) => void;
  onFisgar: (lanceId: number, reacaoMs: number) => void;
  onRecolher: (lanceId: number, posicao: number | null) => void;
  onAbandonar: () => void;
  onIniciarDesafio: (entradaFaiscas: 0 | 1, confirmarEntrada: boolean) => void;
  onResgatarDesafio: () => void;
  onComprarEquipamento: (itemId: PescariaEquipamentoId) => void;
  onVenderCaptura: (capturaId: number) => void;
  onResgatarConquista: (conquistaId: PescariaConquistaId) => void;
  ranking?: PescariaRanking | null;
  rankingLoading?: boolean;
};
