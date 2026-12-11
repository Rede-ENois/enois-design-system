import type { ReactNode } from "react";

import type { ProfileLookPair } from "../../lib/theme/profile-look-pair.js";

import type { ProfileLookDialogMessages } from "./profile-look-dialog-messages.js";

export type ProfileLookDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** O que está gravado hoje (as duas vitrines). */
  value: ProfileLookPair;
  /** Salvar: recebe as duas vitrines editadas; fechar é decisão de quem chama. */
  onSave: (next: ProfileLookPair) => void;
  /**
   * Cada mudança do rascunho, antes do "Salvar". Serve para o dono do perfil se vestir com o
   * que está sendo escolhido — a prévia acontece sobre a página real, não numa miniatura.
   */
  onDraftChange?: (next: ProfileLookPair) => void;
  saving?: boolean;
  /**
   * Conteúdo do separador "Identidade" (nome, tag de contribuinte). Moram aqui porque acompanham o
   * perfil e quem o visita vê — diferente das cores do app, que são só deste aparelho.
   */
  identitySlot?: ReactNode;
  /** Conteúdo do separador "Itens" (cosméticos possuídos). */
  itemsSlot?: ReactNode;
  /** Rótulos dos separadores; `messages` mantém o padrão (i18n) quando quem chama não manda. */
  messages?: ProfileLookDialogMessages;
};
