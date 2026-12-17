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
 * With `onResetEncryptionPassword` a device that received the key pair but does not remember the
 * password that protects it can define a new one (the old password is not asked).
 */
export function E2eSetupBanner({
  hasPassword,
  onSetupWithPassword,
  onDefinePassword,
  onResetEncryptionPassword,
}: E2eSetupBannerProps) {
  const messages = useMessages().e2eSetupBanner;
  const [oldForgotten, setOldForgotten] = useState(false);
  const [resetDone, setResetDone] = useState(false);
  const [step, setStep] = useState<"idle" | "password" | "define" | "redefine" | "loading">("idle");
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
    setOldForgotten(false);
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

  const handleRedefine = async (e: FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      setError(messages.validationMinLength);
      return;
    }
    if (newPassword !== confirmPassword) {
      setError(messages.validationMismatch);
      return;
    }
    setError(null);
    setStep("loading");
    if (!(await onResetEncryptionPassword!(newPassword))) {
      setError(messages.redefinirError);
      setStep("redefine");
      return;
    }
    setResetDone(true);
    setStep("idle");
  };

  const startRedefine = () => {
    setError(null);
    setOldForgotten(true);
    setStep("redefine");
  };

  if (step === "idle") {
    return (
      <div className="flex items-center gap-3 rounded-lg border border-primary/20 bg-primary/5 px-4 py-3">
        <Lock className="h-4 w-4 shrink-0 text-primary" />

        <p className="min-w-0 flex-1 text-xs text-text-subtle">
          {resetDone ? messages.redefinirDone : messages.prompt}
        </p>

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
          <p className="mb-1 text-xs text-text-subtle">{messages.passwordPrompt}</p>

          <p className="mb-2 text-[11px] text-text-subtle/80">{messages.passwordHint}</p>

          <div className="flex gap-2">
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={messages.passwordPlaceholder}
              className="h-8 text-xs"
              autoFocus
            />

            <Button type="submit" size="sm" className="shrink-0 text-xs">
              {messages.activate}
            </Button>
          </div>
          {error && <p className="mt-1 text-xs text-destructive">{error}</p>}

          {onResetEncryptionPassword && !oldForgotten && (
            <button
              type="button"
              onClick={startRedefine}
              className="mt-2 text-[11px] font-medium text-primary underline underline-offset-2"
            >
              {messages.forgotEncryptionPassword}
            </button>
          )}

          {onResetEncryptionPassword && oldForgotten && (
            <p className="mt-2 text-[11px] text-text-subtle" data-e2e-old-forgotten>
              {messages.oldPasswordForgotten}
            </p>
          )}
        </form>
      </>
    );
  }

  if (step === "redefine") {
    return (
      <form
        onSubmit={handleRedefine}
        className="rounded-lg border border-primary/20 bg-primary/5 px-4 py-3"
      >
        <p className="mb-1 text-xs text-text-subtle">{messages.redefinirPrompt}</p>

        <p className="mb-2 text-[11px] text-text-subtle/80">{messages.oldPasswordForgottenNote}</p>

        <div className="space-y-2">
          <Input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder={messages.redefinirNewPlaceholder}
            aria-label={messages.redefinirNewPlaceholder}
            className="h-8 text-xs"
            minLength={8}
            autoFocus
          />
          <Input
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder={messages.redefinirConfirmPlaceholder}
            aria-label={messages.redefinirConfirmPlaceholder}
            className="h-8 text-xs"
            minLength={8}
          />

          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="text-xs"
              onClick={() => {
                setError(null);
                setStep("password");
              }}
            >
              {messages.redefinirBack}
            </Button>

            <Button type="submit" size="sm" className="min-w-0 flex-1 text-xs">
              {messages.redefinirAction}
            </Button>
          </div>
        </div>
        {error && <p className="mt-1 text-xs text-destructive">{error}</p>}
      </form>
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
