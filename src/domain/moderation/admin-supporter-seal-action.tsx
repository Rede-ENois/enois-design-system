import { useState } from "react";

import { BadgeCheck } from "lucide-react";

import type { AdminSupporterSealActionProps } from "../../types/domain/moderation/admin-supporter-seal-action-props.js";
import { Button } from "../../ui/button.js";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../ui/dialog.js";
import { Input } from "../../ui/input.js";
import { Pill } from "../../ui/pill.js";

/**
 * Registra à mão o selo de apoiador de UMA conta, para quando a doação chegou e o comprovante não
 * foi reconhecido. Mesmo padrão do `AdminRemovePostAction`: motivo obrigatório (10+ caracteres)
 * dentro do diálogo, confirmação explícita e o resultado vem de quem chamou — a view não afirma
 * sucesso sozinha, nem decide permissão (o backend autoriza).
 *
 * A rota recusa o segundo selo (`409`): a conta que já tem um mostra o estado desabilitado, sem
 * botão, porque não há o que fazer ali.
 */
export function AdminSupporterSealAction({
  onGrant,
  pending = false,
  alreadyGranted = false,
  label,
  title,
  description,
  confirmLabel,
  cancelLabel,
  reasonPlaceholder,
  reasonTooShort,
  alreadyGrantedLabel,
  error = null,
}: AdminSupporterSealActionProps) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");

  const clean = reason.trim();
  const tooShort = clean.length > 0 && clean.length < 10;

  const grant = async () => {
    const ok = await onGrant(clean);
    setOpen(false);
    if (ok) setReason("");
  };

  if (alreadyGranted) {
    return <Pill>{alreadyGrantedLabel}</Pill>;
  }

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        className="w-auto rounded-full gap-1.5"
        disabled={pending}
        onClick={() => setOpen(true)}
      >
        <BadgeCheck className="h-3.5 w-3.5" />

        <>{label}</>
      </Button>

      <Dialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) setReason("");
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>

            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            <Input
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder={reasonPlaceholder}
              maxLength={2000}
              aria-label={reasonPlaceholder}
            />

            {tooShort && <p className="text-xs text-text-subtle">{reasonTooShort}</p>}

            {error && <p className="text-xs text-destructive">{error}</p>}
          </div>

          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              className="rounded-full"
              disabled={pending}
              onClick={() => {
                setOpen(false);
                setReason("");
              }}
            >
              <>{cancelLabel}</>
            </Button>

            <Button
              className="rounded-full"
              disabled={pending || clean.length < 10}
              onClick={() => void grant()}
            >
              <>{confirmLabel}</>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
