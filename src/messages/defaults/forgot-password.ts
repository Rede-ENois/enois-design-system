import type { ForgotPasswordMessages } from "../../types/messages/forgot-password-messages.js";

export const forgotPasswordMessages: ForgotPasswordMessages = {
  forgotPasswordDialog: {
    title: "Esqueci minha senha",
    description: "Enviaremos um link de redefinição para o e-mail da sua conta.",
    emailPlaceholder: "seu@email.com",
    emailLabel: "E-mail",
    invalidEmail: "Digite um e-mail válido.",
    sendLink: "Enviar link",
    sendError: "Não foi possível enviar o link. Tente de novo.",
    checkEmail: "Confira seu e-mail",
    sentDescription:
      "Se houver uma conta com esse e-mail, o link de redefinição chega em instantes.",
    understood: "Entendi",
  },
};
