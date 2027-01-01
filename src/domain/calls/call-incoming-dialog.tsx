import { Loader2, Phone, PhoneOff, Video } from "lucide-react";

import { useAdapters } from "../../adapters/adapters-context.js";
import { useMessages } from "../../messages/messages-context.js";
import type { CallIncomingDialogProps } from "../../types/domain/calls/call-incoming-dialog-props.js";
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

function initialsOf(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

export function CallIncomingDialog({
  open,
  callerName,
  callerAvatarUrl,
  kind,
  pending = false,
  error = null,
  heldName = null,
  onAccept,
  onDecline,
}: CallIncomingDialogProps) {
  const messages = useMessages().calls;
  const { resolveMediaUrl } = useAdapters();
  const avatar = callerAvatarUrl ? resolveMediaUrl(callerAvatarUrl) : undefined;
  const kindLabel = kind === "video" ? messages.incomingVideo : messages.incomingAudio;
  const KindIcon = kind === "video" ? Video : Phone;

  return (
    <Dialog open={open} onOpenChange={() => undefined}>
      <DialogContent
        hideClose
        className="z-[70] max-w-sm text-center"
        onEscapeKeyDown={(event) => event.preventDefault()}
      >
        <DialogHeader className="items-center">
          <div className="mb-2 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-primary">
            <KindIcon aria-hidden className="h-7 w-7" />
          </div>

          <DialogTitle className="break-words">{callerName}</DialogTitle>

          <DialogDescription className="text-center">
            {kindLabel}. {messages.incomingFrom(callerName)}
          </DialogDescription>
        </DialogHeader>

        <div className="flex justify-center">
          <Avatar className="h-20 w-20 text-2xl">
            {avatar ? <AvatarImage src={avatar} alt="" /> : null}
            <AvatarFallback>{initialsOf(callerName)}</AvatarFallback>
          </Avatar>
        </div>

        {heldName ? (
          <p className="mx-auto w-fit rounded-full bg-surface-2 px-3 py-1 text-xs text-text-subtle">
            {messages.incomingHeld(heldName)}
          </p>
        ) : null}

        {error ? (
          <p role="alert" className="break-words text-sm text-text-strong">
            {error}
          </p>
        ) : null}

        <DialogFooter className="grid grid-cols-2 gap-2 sm:grid-cols-2">
          <Button
            type="button"
            variant="destructive"
            className="rounded-full"
            aria-label={messages.decline}
            disabled={pending}
            onClick={onDecline}
          >
            <PhoneOff aria-hidden />
            {messages.decline}
          </Button>

          <Button
            type="button"
            className="rounded-full"
            aria-label={messages.accept}
            disabled={pending}
            onClick={onAccept}
          >
            {pending ? <Loader2 aria-hidden className="animate-spin" /> : <Phone aria-hidden />}
            {pending ? messages.accepting : messages.accept}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
