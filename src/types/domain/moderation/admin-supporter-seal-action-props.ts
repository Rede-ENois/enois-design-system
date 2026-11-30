export type AdminSupporterSealActionProps = {
  /**
   * Registers the supporter seal with the trimmed reason (10+ characters). Resolves `true` when the
   * backend accepted it; the view closes the confirmation either way and never claims success alone.
   */
  onGrant: (reason: string) => Promise<boolean>;
  pending?: boolean;
  /** Account already has a seal (manual or from a confirmed donation): the button stays disabled. */
  alreadyGranted?: boolean;
  label: string;
  /** Texts of the confirmation opened by the button. */
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel: string;
  reasonPlaceholder: string;
  reasonTooShort: string;
  /** Shown in place of the button when `alreadyGranted`. */
  alreadyGrantedLabel: string;
  error?: string | null;
};
