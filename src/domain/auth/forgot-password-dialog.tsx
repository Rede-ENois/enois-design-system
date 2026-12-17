import { type FormEvent, useState } from "react";

import { ArrowRight, Loader2, MailCheck } from "lucide-react";

import { useMessages } from "../../messages/messages-context.js";
import type { ForgotPasswordDialogProps } from "../../types/domain/auth/forgot-password-dialog-props.js";
import { Button } from "../../ui/button.js";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "../../ui/dialog.js";
import { Input } from "../../ui/input.js";
import { Label } from "../../ui/label.js";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * "Esqueci minha senha": pede o e-mail e o app manda o link de redefinição. Quem já tinha o
 * diálogo na tela de entrar usa este mesmo componente; o banner de criptografia oferece o mesmo
 * caminho sem duplicar o formulário.
 */
export function ForgotPasswordDialog({ open, onOpenChange, onSubmit }: ForgotPasswordDialogProps) {
  const messages = useMessages().forgotPasswordDialog;
  const [emailError, setEmailError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const close = () => {
    setSent(false);
    setEmailError(null);
    setError(null);
    setLoading(false);
    onOpenChange(false);
  };

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get("email") ?? "").trim();
    if (!EMAIL.test(email)) {
      setEmailError(messages.invalidEmail);
      return;
    }
    setEmailError(null);
    setError(null);
    setLoading(true);
    try {
      if (await onSubmit(email)) setSent(true);
      else setError(messages.sendError);
    } catch {
      setError(messages.sendError);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => (v ? onOpenChange(v) : close())}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-semibold tracking-tight">{messages.title}</DialogTitle>
        </DialogHeader>

        {sent ? (
          <div className="space-y-4 pb-2 pt-2">
            <div className="flex items-start gap-3 rounded-xl bg-primary/10 p-4">
              <MailCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary" />

              <div>
                <p className="text-sm font-medium">{messages.checkEmail}</p>

                <p className="mt-1 text-sm text-muted-foreground">{messages.sentDescription}</p>
              </div>
            </div>

            <Button className="w-full rounded-full" onClick={close}>
              {messages.understood}
            </Button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4 pb-2 pt-2" noValidate>
            <p className="text-sm text-muted-foreground">{messages.description}</p>

            <div className="space-y-1.5">
              <Label className="text-sm font-medium">{messages.emailLabel}</Label>

              <Input
                aria-label={messages.emailPlaceholder}
                name="email"
                type="email"
                placeholder={messages.emailPlaceholder}
                autoComplete="email"
                required
                maxLength={255}
              />
              {emailError && <p className="text-xs text-destructive">{emailError}</p>}
            </div>

            {error && <p className="text-xs text-destructive">{error}</p>}

            <Button type="submit" className="w-full gap-2 rounded-full" disabled={loading}>
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <span>{messages.sendLink}</span>

                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
