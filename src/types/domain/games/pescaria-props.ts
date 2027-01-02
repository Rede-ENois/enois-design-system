import type { PescariaPainelProps } from "./pescaria-painel-props.js";
import type { PescariaState } from "./pescaria-state.js";

/** Props da view da Pescaria de Bolso; todo texto vem de useMessages().pescaria. */
export type PescariaProps = Omit<PescariaPainelProps, "state"> & {
  loading: boolean;
  loadError: boolean;
  onRetryLoad: () => void;
  actionError?: string | null;
  state?: PescariaState | null;
  soundEnabled?: boolean;
  onToggleSound?: () => void;
  backHref?: string;
  walletHref?: string;
  walletLabel?: string | null;
};
