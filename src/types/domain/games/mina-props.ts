import type { MinaActionKey } from "./mina-action-key.js";
import type { MinaMarcoId } from "./mina-marco-id.js";
import type { MinaMelhoriaId } from "./mina-melhoria-id.js";
import type { MinaState } from "./mina-state.js";

/** Props da view da Mina Infinita; todo texto vem de useMessages().mina. */
export type MinaProps = {
  loading: boolean;
  loadError: boolean;
  onRetryLoad: () => void;
  state?: MinaState | null;
  pendingAction?: MinaActionKey | null;
  actionError?: string | null;
  soundEnabled?: boolean;
  onToggleSound?: () => void;
  backHref?: string;
  walletHref?: string;
  walletLabel?: string | null;
  onMine: (cliques: number) => void;
  onHitBoss: (cliques: number) => void;
  onImprove: (id: MinaMelhoriaId) => void;
  onDig: () => void;
  onClaim: (id: MinaMarcoId) => void;
};
