import type { ExperienciasLojaItem } from "./experiencias-loja-item.js";

/** Props da loja cosmética das experiências; textos fixos via useMessages().experienciasLoja. */
export type ExperienciasLojaProps = {
  loading: boolean;
  loadError: boolean;
  onRetryLoad: () => void;
  items: readonly ExperienciasLojaItem[];
  pendingItemId?: string | null;
  actionError?: string | null;
  actionMessage?: string | null;
  walletHref?: string;
  walletLabel?: string | null;
  onBuy: (itemId: string) => void;
};
