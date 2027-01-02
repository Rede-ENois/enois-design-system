import type { TavernaActionKey } from "./taverna-action-key.js";
import type { TavernaFuncionarioId } from "./taverna-funcionario-id.js";
import type { TavernaMelhoriaId } from "./taverna-melhoria-id.js";
import type { TavernaObjetivoId } from "./taverna-objetivo-id.js";
import type { TavernaState } from "./taverna-state.js";

/** Props da view da Taverna Idle; todo texto vem de useMessages().taverna. */
export type TavernaProps = {
  loading: boolean;
  loadError: boolean;
  onRetryLoad: () => void;
  state?: TavernaState | null;
  pendingAction?: TavernaActionKey | null;
  actionError?: string | null;
  soundEnabled?: boolean;
  onToggleSound?: () => void;
  backHref?: string;
  walletHref?: string;
  walletLabel?: string | null;
  onImprove: (id: TavernaMelhoriaId) => void;
  onHire: (id: TavernaFuncionarioId) => void;
  onClaim: (id: TavernaObjetivoId) => void;
};
