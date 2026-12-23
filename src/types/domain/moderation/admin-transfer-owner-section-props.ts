import type { AdminTransferOwnerData } from "./admin-transfer-owner-data.js";

export type AdminTransferOwnerSectionProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Name of the community or group whose administration is being handed over. */
  entityName: string;
  /** Already localized: dialog title, description of the entity and the confirmation button. */
  title: string;
  description: string;
  reasonLabel: string;
  reasonPlaceholder: string;
  reasonTooShort: string;
  emptyLabel: string;
  confirmLabel: string;
  cancelLabel: string;
  /** Already formatted last-login label prefix ("Último login: {when}") and the never-logged-in label. */
  lastLogin: (when: string) => string;
  neverLoggedIn: string;
  /** Members that can receive the administration (the current owner is already excluded). */
  candidates: AdminTransferOwnerData[];
  loading?: boolean;
  error?: string | null;
  pending?: boolean;
  /** Reports who the administrator picked and their trimmed reason; the container calls the API. */
  onConfirm: (userId: string, reason: string) => void;
};
