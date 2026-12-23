import { useState } from "react";

import { UserRoundCheck } from "lucide-react";

import { useAdapters } from "../../adapters/adapters-context.js";
import type { AdminTransferOwnerSectionProps } from "../../types/domain/moderation/admin-transfer-owner-section-props.js";
import { Avatar, AvatarFallback, AvatarImage } from "../../ui/avatar.js";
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

/**
 * Dialog that hands the administration of a community or group over to an active member when the
 * current owner is inactive (issue #1392). Like the member list, the view never checks permission
 * or activity: the container passes the candidates the API gave and the backend refuses inactive
 * owners, inactive targets and non-members. The view only draws, keeps the chosen member and the
 * reason typed so far, and reports the intent through `onConfirm`.
 */
export function AdminTransferOwnerSection({
  open,
  onOpenChange,
  entityName,
  title,
  description,
  reasonLabel,
  reasonPlaceholder,
  reasonTooShort,
  emptyLabel,
  confirmLabel,
  cancelLabel,
  lastLogin,
  neverLoggedIn,
  candidates,
  loading = false,
  error = null,
  pending = false,
  onConfirm,
}: AdminTransferOwnerSectionProps) {
  const { resolveMediaUrl } = useAdapters();
  const [selected, setSelected] = useState<string | null>(null);
  const [reason, setReason] = useState("");

  const clean = reason.trim();
  const tooShort = clean.length > 0 && clean.length < 10;

  const close = () => {
    setSelected(null);
    setReason("");
    onOpenChange(false);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next && !pending) close();
        if (next) onOpenChange(true);
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>

          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <div className="max-h-64 space-y-1 overflow-y-auto">
          {candidates.map((member) => (
            <button
              key={member.userId}
              type="button"
              disabled={pending}
              onClick={() => setSelected(member.userId)}
              aria-pressed={selected === member.userId}
              className={`flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left transition hover:bg-muted disabled:opacity-60 ${
                selected === member.userId ? "bg-muted" : ""
              }`}
            >
              <Avatar className="h-8 w-8">
                {member.avatar && <AvatarImage src={resolveMediaUrl(member.avatar)} alt="" />}

                <AvatarFallback>
                  {(member.name ?? member.username ?? "?").slice(0, 1)}
                </AvatarFallback>
              </Avatar>

              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">
                  {member.name ?? member.username ?? member.userId}
                </span>

                <span className="block truncate text-xs text-text-subtle">
                  {member.username ? `@${member.username}` : ""} ·{" "}
                  {member.lastLoginLabel ? lastLogin(member.lastLoginLabel) : neverLoggedIn}
                </span>
              </span>
            </button>
          ))}

          {!loading && candidates.length === 0 && (
            <p className="px-2 py-3 text-sm text-text-subtle">{emptyLabel}</p>
          )}
        </div>

        <div className="space-y-1">
          <Input
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder={reasonPlaceholder}
            aria-label={reasonLabel}
            maxLength={2000}
          />

          {tooShort && <p className="text-xs text-text-subtle">{reasonTooShort}</p>}

          {error && <p className="text-xs text-destructive">{error}</p>}
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" className="rounded-full" disabled={pending} onClick={close}>
            <>{cancelLabel}</>
          </Button>

          <Button
            className="rounded-full gap-1.5"
            disabled={pending || !selected || clean.length < 10}
            onClick={() => {
              if (!selected || clean.length < 10) return;
              onConfirm(selected, clean);
            }}
          >
            <UserRoundCheck className="h-3.5 w-3.5" />

            <>{confirmLabel}</>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
