export type E2eSetupBannerProps = {
  /** Accounts with a password unlock with it; OAuth-only accounts define one first. */
  hasPassword: boolean;
  /** Restores or generates the key pair; resolves `false` on failure (the form shows the error). */
  onSetupWithPassword: (password: string) => Promise<boolean>;
  /** Defines the account password and generates the key pair; resolves `false` on failure. */
  onDefinePassword: (newPassword: string) => Promise<boolean>;
  /**
   * Redefines the password that protects the messages on a device that already has the key pair
   * (a new device opened with the account password): the old password is not asked. Without it the
   * password form offers no way forward for someone who does not remember the old password.
   */
  onResetEncryptionPassword?: (newPassword: string) => Promise<boolean>;
};
