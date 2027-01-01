import { Maximize2, MicOff, PhoneOff, Users, VideoOff } from "lucide-react";

import { useMessages } from "../../messages/messages-context.js";
import type { CallMinimizedBarProps } from "../../types/domain/calls/call-minimized-bar-props.js";
import { Button } from "../../ui/button.js";

export function CallMinimizedBar({
  title,
  statusLabel,
  elapsedLabel,
  participantCount,
  audioMuted = false,
  videoOff = false,
  onExpand,
  onHangUp,
}: CallMinimizedBarProps) {
  const messages = useMessages().calls;

  return (
    <section
      aria-label={title}
      data-call-minimized
      className="fixed bottom-20 right-3 z-50 flex max-w-[calc(100vw-1.5rem)] items-center gap-1 rounded-2xl border border-border-soft bg-surface-card p-1.5 pr-2 shadow-card sm:bottom-4 sm:right-4"
    >
      <button
        type="button"
        onClick={onExpand}
        aria-label={messages.expand}
        className="flex min-w-0 flex-1 items-center gap-2 rounded-xl px-2 py-1.5 text-left transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-sm font-semibold text-text-strong">{title}</span>

          <span className="flex items-center gap-1.5 text-xs text-text-subtle">
            {statusLabel ? <span className="truncate">{statusLabel}</span> : null}
            {elapsedLabel ? <span>{elapsedLabel}</span> : null}
            <span className="inline-flex items-center gap-0.5">
              <Users aria-hidden className="h-3 w-3" />
              {participantCount}
            </span>
          </span>
        </span>

        {audioMuted ? (
          <MicOff aria-label={messages.muted} className="h-3.5 w-3.5 shrink-0 text-destructive" />
        ) : null}

        {videoOff ? (
          <VideoOff
            aria-label={messages.cameraOff}
            className="h-3.5 w-3.5 shrink-0 text-text-subtle"
          />
        ) : null}

        <Maximize2 aria-hidden className="h-4 w-4 shrink-0 text-text-subtle" />
      </button>

      <Button
        type="button"
        size="icon"
        variant="destructive"
        aria-label={messages.hangUp}
        title={messages.hangUp}
        onClick={onHangUp}
        className="h-10 w-10 shrink-0 rounded-full"
      >
        <PhoneOff aria-hidden />
      </Button>
    </section>
  );
}
