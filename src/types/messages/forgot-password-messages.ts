export type ForgotPasswordMessages = {
  /** "Esqueci minha senha" no banner de criptografia: abre o envio do link de redefinição. */
  forgotPasswordDialog: {
    title: string;
    description: string;
    emailPlaceholder: string;
    /** Visible label of the e-mail field (the placeholder doubles as the accessible name). */
    emailLabel: string;
    invalidEmail: string;
    sendLink: string;
    sendError: string;
    checkEmail: string;
    sentDescription: string;
    understood: string;
  };
};
