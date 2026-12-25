import { HeartPulse } from "lucide-react";

import { useMessages } from "../../messages/messages-context.js";
import type { HealthyUsageDialogProps } from "../../types/domain/wellbeing/healthy-usage-dialog-props.js";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "../../ui/dialog.js";

import { HealthyUsagePanel } from "./healthy-usage-panel.js";

/**
 * Uso saudável, em diálogo. O conteúdo é o `HealthyUsagePanel`; aqui ficam só a moldura, o
 * título e o reinício do formulário a cada ABERTURA.
 */
export function HealthyUsageDialog({ open, onOpenChange, ...panel }: HealthyUsageDialogProps) {
  const messages = useMessages().healthyUsageDialog;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-normal">
            <HeartPulse className="h-5 w-5 text-primary" />

            <>{messages.title}</>
          </DialogTitle>
        </DialogHeader>

        {open && <HealthyUsagePanel key="aberto" {...panel} />}
      </DialogContent>
    </Dialog>
  );
}
