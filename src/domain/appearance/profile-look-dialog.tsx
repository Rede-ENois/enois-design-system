import { useEffect, useRef, useState } from "react";

import { useMessages } from "../../messages/messages-context.js";
import type { LookTab } from "../../types/domain/appearance/look-tab.js";
import type { ProfileLookDialogProps } from "../../types/domain/appearance/profile-look-dialog-props.js";
import type { ProfileLookPair } from "../../types/lib/theme/profile-look-pair.js";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../../ui/dialog.js";

import { ProfileLookPanel } from "./profile-look-panel.js";

/**
 * Aparência da vitrine, em diálogo.
 *
 * O conteúdo é o `ProfileLookPanel`; aqui ficam a moldura do diálogo e o reinício do rascunho
 * a cada ABERTURA (salvar/refazer a consulta não pode apagar o que a pessoa acabou de escolher
 * enquanto o diálogo está aberto). "Cancelar" fecha sem gravar; "Salvar" entrega as duas
 * vitrines editadas e quem chama decide fechar.
 */
export function ProfileLookDialog({
  open,
  onOpenChange,
  value,
  onSave,
  onDraftChange,
  saving,
  identitySlot,
  itemsSlot,
  messages: labels,
}: ProfileLookDialogProps) {
  const messages = useMessages().profileLookDialog;
  const [initial, setInitial] = useState<ProfileLookPair>(value);
  const wasOpen = useRef(false);

  // Só reabastece o rascunho na ABERTURA: salvar/refazer a consulta não pode apagar o que a
  // pessoa acabou de escolher enquanto o diálogo está aberto.
  useEffect(() => {
    if (open && !wasOpen.current) setInitial(value);
    wasOpen.current = open;
  }, [open, value]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-normal">{messages.title}</DialogTitle>

          <DialogDescription>{messages.description}</DialogDescription>
        </DialogHeader>

        <ProfileLookPanel
          key={open ? "aberto" : "fechado"}
          value={initial}
          onSave={onSave}
          onDraftChange={onDraftChange}
          saving={saving}
          identitySlot={identitySlot}
          itemsSlot={itemsSlot}
          messages={labels}
          onCancel={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
