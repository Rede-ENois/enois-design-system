import { type FormEvent, useState } from "react";

import { Loader2, Lock } from "lucide-react";

import { useMessages } from "../../messages/messages-context.js";
import type { E2eSetupBannerProps } from "../../types/domain/messages/e2e-setup-banner-props.js";
import { Button } from "../../ui/button.js";
import { Input } from "../../ui/input.js";
import { ForgotPasswordDialog } from "../auth/forgot-password-dialog.js";

/**
 * Banner at the top of the chat while end-to-end encryption is not set up.
 * - Accounts with a password: asks for it to restore or generate the key pair.
 * - OAuth-only accounts: asks them to define a password first.
 * The app hides the banner once a callback resolves `true`.
 * With `onRequestPasswordReset` the password field also gets "Forgot your password?": the link
 * opens `ForgotPasswordDialog`, so someone who lost the password has a way back into the account,
 * and `passwordResetNote` tells them what a reset does not restore (the old messages).
 */
export function E2eSetupBanner({
  hasPassword,
  onSetupWithPassword,
  onDefinePassword,
  onRequestPasswordReset,
  passwordResetNote,
}: E2eSetupBannerProps) {
  const messages = useMessages();
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotError, setForgotError] = useState<string | null>(null);
  const [step, setStep] = useState<"idle" | "password" | "define" | "loading">("idle");
  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleRequestReset = async (email: string): Promise<boolean> => {
    setForgotError(null);
    if (await onRequestPasswordReset!(email).catch(() => false)) return true;
    setForgotError(messages.forgotPasswordDialog.sendError);
    return false;
  };

  const handleSetupWithPassword = async (e: FormEvent) => {
    e.preventDefault();
    if (!password.trim()) return;
    setError(null);
    setStep("loading");
    if (!(await onSetupWithPassword(password))) {
      setError(messages.e2eSetupBanner.passwordError);
      setStep("password");
    }
  };

  const handleDefinePassword = async (e: FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      setError(messages.e2eSetupBanner.validationMinLength);
      return;
    }
    if (newPassword !== confirmPassword) {
      setError(messages.e2eSetupBanner.validationMismatch);
      return;
    }
    setError(null);
    setStep("loading");
    if (!(await onDefinePassword(newPassword))) {
      setError(messages.e2eSetupBanner.defineError);
      setStep("define");
    }
  };

  if (step === "idle") {
    return (
      <div className="flex items-center gap-3 rounded-lg border border-primary/20 bg-primary/5 px-4 py-3">
        <Lock className="h-4 w-4 shrink-0 text-primary" />

        <p className="flex-1 text-xs text-text-subtle">{messages.e2eSetupBanner.prompt}</p>

        <Button
          size="sm"
          variant="outline"
          onClick={() => setStep(hasPassword ? "password" : "define")}
          className="shrink-0 text-xs"
        >
          {messages.e2eSetupBanner.activate}
        </Button>
      </div>
    );
  }

  if (step === "loading") {
    return (
      <div className="flex items-center justify-center gap-2 rounded-lg border border-primary/20 bg-primary/5 px-4 py-3">
        <Loader2 className="h-4 w-4 animate-spin text-primary" />

        <span className="text-xs text-text-subtle">{messages.e2eSetupBanner.loading}</span>
      </div>
    );
  }

  if (step === "password") {
    return (
      <>
        <form
          onSubmit={handleSetupWithPassword}
          className="rounded-lg border border-primary/20 bg-primary/5 px-4 py-3"
        >
          <p className="mb-1 text-xs text-text-subtle">{messages.e2eSetupBanner.passwordPrompt}</p>

          <p className="mb-2 text-[11px] text-text-subtle/80">
            {messages.e2eSetupBanner.passwordHint}
          </p>

          <div className="flex gap-2">
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={messages.e2eSetupBanner.passwordPlaceholder}
              className="h-8 text-xs"
              autoFocus
            />

            <Button type="submit" size="sm" className="shrink-0 text-xs">
              {messages.e2eSetupBanner.activate}
            </Button>
          </div>
          {error && <p className="mt-1 text-xs text-destructive">{error}</p>}

          {onRequestPasswordReset && (
            <div className="mt-2 flex flex-wrap items-center gap-x-2 text-[11px] text-text-subtle">
              <span>{messages.e2eSetupBanner.passwordForgot}</span>

              <button
                type="button"
                onClick={() => setForgotOpen(true)}
                className="font-medium text-primary underline underline-offset-2"
              >
                {messages.forgotPasswordDialog.title}
              </button>
              {forgotError && <span className="text-destructive">{forgotError}</span>}
            </div>
          )}

          {passwordResetNote && (
            <p className="mt-2 text-[11px] text-text-subtle">{passwordResetNote}</p>
          )}
        </form>

        {onRequestPasswordReset && (
          <ForgotPasswordDialog
            open={forgotOpen}
            onOpenChange={setForgotOpen}
            onSubmit={handleRequestReset}
          />
        )}
      </>
    );
  }

  // step === "define"
  return (
    <form
      onSubmit={handleDefinePassword}
      className="rounded-lg border border-primary/20 bg-primary/5 px-4 py-3"
    >
      <p className="mb-2 text-xs text-text-subtle">{messages.e2eSetupBanner.definePrompt}</p>

      <div className="space-y-2">
        <Input
          type="password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          placeholder={messages.e2eSetupBanner.newPasswordPlaceholder}
          className="h-8 text-xs"
          minLength={8}
          autoFocus
        />
        <Input
          type="password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          placeholder={messages.e2eSetupBanner.confirmPasswordPlaceholder}
          className="h-8 text-xs"
          minLength={8}
        />

        <Button type="submit" size="sm" className="w-full text-xs">
          {messages.e2eSetupBanner.defineAction}
        </Button>
      </div>
      {error && <p className="mt-1 text-xs text-destructive">{error}</p>}
    </form>
  );
}
