import type { AppearanceMessages } from "../../messages/appearance-messages.js";

/** Rótulos dos separadores da "Aparência do perfil", incluindo identidade e itens. */
export type ProfileLookDialogMessages = Pick<
  AppearanceMessages["profileLookDialog"],
  "tabSocial" | "tabProfessional" | "tabIdentity" | "tabItems"
>;
