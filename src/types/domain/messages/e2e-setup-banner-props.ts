export type E2eSetupBannerProps = {
  /** Accounts with a password unlock with it; OAuth-only accounts define one first. */
  hasPassword: boolean;
  /** Restores or generates the key pair; resolves `false` on failure (the form shows the error). */
  onSetupWithPassword: (password: string) => Promise<boolean>;
  /** Defines the account password and generates the key pair; resolves `false` on failure. */
  onDefinePassword: (newPassword: string) => Promise<boolean>;
  /**
   * Sends the password reset link for the e-mail. Without it the password form offers no way out
   * for someone who forgot the password.
   */
  onRequestPasswordReset?: (email: string) => Promise<boolean>;
  /** What a reset does NOT do (it does not open the history of this device), shown by the link. */
  passwordResetNote?: string;
};
