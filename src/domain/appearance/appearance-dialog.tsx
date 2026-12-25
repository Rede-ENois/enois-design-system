import { useMessages } from "../../messages/messages-context.js";
import type { AppearanceDialogProps } from "../../types/domain/appearance/appearance-dialog-props.js";
import type { AppearancePanelProps } from "../../types/domain/appearance/appearance-panel-props.js";
import { Button } from "../../ui/button.js";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../../ui/dialog.js";

import { AppearancePanel, AppearanceResetButton } from "./appearance-panel.js";

/**
 * Personalização do tema, em diálogo.
 *
 * O conteúdo é o `AppearancePanel`; aqui ficam só a moldura do diálogo e o rodapé
 * ("Restaurar" + "Concluído"). As mudanças valem na hora — o diálogo é o próprio preview, com
 * uma amostra do app ao lado e um aviso de contraste que avisa quando a combinação fica difícil
 * de ler. Não há "salvar" porque não há o que desfazer depois: é preferência.
 */
export function AppearanceDialog({
  open,
  onOpenChange,
  onReset,
  sellDialog,
  mode,
  onModeChange,
  settings,
  onSettingsChange,
  collectionId,
  activeCollection,
  onCollectionSelect,
  previewCollectionId,
  onCollectionPreview,
  purchasedThemes,
  widgetBackground,
  onWidgetBackgroundChange,
  pageBackground,
  onPageBackgroundChange,
  onExport,
  onImport,
  fileStatus,
  onSell,
}: AppearanceDialogProps) {
  const messages = useMessages().appearanceDialog;
  const panel: AppearancePanelProps = {
    mode,
    onModeChange,
    settings,
    onSettingsChange,
    collectionId,
    activeCollection,
    onCollectionSelect,
    previewCollectionId,
    onCollectionPreview,
    purchasedThemes,
    widgetBackground,
    onWidgetBackgroundChange,
    pageBackground,
    onPageBackgroundChange,
    onExport,
    onImport,
    fileStatus,
    onSell,
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-normal">{messages.title}</DialogTitle>

          <DialogDescription>{messages.description}</DialogDescription>
        </DialogHeader>

        <div className="pt-2">
          <AppearancePanel {...panel} />
        </div>

        <div className="flex flex-wrap justify-between gap-2 border-t border-border-soft pt-4">
          <AppearanceResetButton onReset={onReset} />

          <Button
            type="button"
            className="w-auto rounded-full px-6 text-sm"
            onClick={() => onOpenChange(false)}
          >
            {messages.done}
          </Button>
        </div>
      </DialogContent>

      {sellDialog}
    </Dialog>
  );
}
