import { useEffect, useState } from "react";

import { Loader2 } from "lucide-react";

import { useMessages } from "../../messages/messages-context.js";
import type { CallReportDialogProps } from "../../types/domain/calls/call-report-dialog-props.js";
import { Button } from "../../ui/button.js";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../ui/dialog.js";
import { Label } from "../../ui/label.js";
import { Select } from "../../ui/select.js";
import { Textarea } from "../../ui/textarea.js";

const DEFAULT_MAX_DESCRIPTION = 1200;

export function CallReportDialog({
  open,
  onOpenChange,
  people,
  reasons,
  defaultReportedUserId = null,
  loadingPeople = false,
  captureDataUrl = null,
  capturePending = false,
  pending = false,
  error = null,
  maxDescriptionLength = DEFAULT_MAX_DESCRIPTION,
  onSubmit,
}: CallReportDialogProps) {
  const messages = useMessages().calls;
  const [reportedUserId, setReportedUserId] = useState<string | null>(null);
  const [reason, setReason] = useState<string | null>(null);
  const [description, setDescription] = useState("");

  useEffect(() => {
    if (open) return;
    setReportedUserId(null);
    setReason(null);
    setDescription("");
  }, [open]);

  const chosenUser = reportedUserId ?? defaultReportedUserId ?? people[0]?.userId ?? "";
  const chosenReason = reason ?? reasons[0]?.value ?? "";
  const canSend = chosenUser !== "" && chosenReason !== "" && !pending && !capturePending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="z-[80] max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-normal">{messages.dialog.title}</DialogTitle>

          <DialogDescription>{messages.dialog.description}</DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="call-report-who">{messages.dialog.who}</Label>

            {loadingPeople ? (
              <p className="text-sm text-text-subtle">
                <Loader2 aria-hidden className="mr-2 inline h-4 w-4 animate-spin" />
              </p>
            ) : people.length === 0 ? (
              <p className="text-sm text-text-subtle">{messages.dialog.whoEmpty}</p>
            ) : (
              <Select
                id="call-report-who"
                value={chosenUser}
                onChange={(event) => setReportedUserId(event.target.value)}
              >
                {people.map((person) => (
                  <option key={person.userId} value={person.userId}>
                    {person.displayName}
                  </option>
                ))}
              </Select>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="call-report-reason">{messages.dialog.reason}</Label>

            <Select
              id="call-report-reason"
              value={chosenReason}
              onChange={(event) => setReason(event.target.value)}
            >
              {reasons.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="call-report-description">{messages.dialog.descriptionLabel}</Label>

            <Textarea
              id="call-report-description"
              rows={4}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder={messages.dialog.descriptionPlaceholder}
              maxLength={maxDescriptionLength}
            />
          </div>

          <div className="space-y-1.5">
            <p className="text-sm font-medium text-text-strong">{messages.dialog.capture}</p>

            {capturePending ? (
              <p className="text-xs text-text-subtle">
                <Loader2 aria-hidden className="mr-2 inline h-3 w-3 animate-spin" />
                {messages.dialog.capturePending}
              </p>
            ) : captureDataUrl ? (
              <div className="space-y-1">
                <img
                  src={captureDataUrl}
                  alt={messages.dialog.captureAlt}
                  className="w-full rounded-lg border border-border-soft"
                />

                <p className="text-xs text-text-subtle">{messages.dialog.captureReady}</p>
              </div>
            ) : (
              <p className="text-xs text-text-subtle">{messages.dialog.captureMissing}</p>
            )}
          </div>

          {error ? (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          ) : null}
        </div>

        <DialogFooter className="gap-2">
          <Button
            type="button"
            variant="outline"
            className="rounded-full"
            aria-label={messages.dialog.cancel}
            disabled={pending}
            onClick={() => onOpenChange(false)}
          >
            {messages.dialog.cancel}
          </Button>

          <Button
            type="button"
            className="rounded-full"
            aria-label={messages.dialog.send}
            disabled={!canSend}
            onClick={() =>
              onSubmit({
                reportedUserId: chosenUser,
                reason: chosenReason,
                description: description.trim(),
              })
            }
          >
            {pending ? messages.dialog.sending : messages.dialog.send}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
