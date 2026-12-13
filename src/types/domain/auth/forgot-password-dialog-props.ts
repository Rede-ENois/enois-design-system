export type ForgotPasswordDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Sends the recovery link for the e-mail; resolves `false` when it could not be sent. */
  onSubmit: (email: string) => Promise<boolean>;
};
