import type { ProfileLookDialogProps } from "./profile-look-dialog-props.js";

/**
 * O miolo da "Aparência do perfil" (sem o diálogo em volta), para a página única de
 * "Aparência e personalização" reaproveitar. `showActions` e `onCancel` controlam o rodapé
 * (Cancelar/Salvar) que o diálogo mostra.
 */
export type ProfileLookPanelProps = Omit<ProfileLookDialogProps, "open" | "onOpenChange"> & {
  /** Mostra o rodapé com o "Salvar"; no diálogo é sempre ligado, na página pode ficar fora. */
  showActions?: boolean;
  /** Fecha/cancela (o diálogo passa o próprio fechar; a página pode omitir). */
  onCancel?: () => void;
};
