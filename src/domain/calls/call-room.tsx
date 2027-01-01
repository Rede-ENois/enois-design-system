import { Crown, Loader2, Minimize2, Users, X } from "lucide-react";

import { cn } from "../../lib/utils.js";
import { useMessages } from "../../messages/messages-context.js";
import type { CallRoomProps } from "../../types/domain/calls/call-room-props.js";
import { Button } from "../../ui/button.js";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "../../ui/dialog.js";

import { CallControls } from "./call-controls.js";
import { CallDeviceSettings } from "./call-device-settings.js";
import { CallReportDialog } from "./call-report-dialog.js";
import { CallTile } from "./call-tile.js";

const gridClass = (count: number): string => {
  if (count <= 1) return "grid-cols-1";
  if (count === 2) return "grid-cols-1 sm:grid-cols-2";
  if (count <= 4) return "grid-cols-2";
  return "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4";
};

export function CallRoom({
  open,
  title,
  subtitle,
  statusLabel,
  participants,
  hostUserId,
  topology,
  elapsedLabel,
  controls,
  onToggleMinimize,
  error,
  onDismissError,
  onReportParticipant,
  reportDialog,
  deviceSettings,
  className,
}: CallRoomProps) {
  const messages = useMessages().calls;

  if (!open) return null;

  const size = participants.length;
  const hostParticipant = hostUserId
    ? participants.find((participant) => participant.userId === hostUserId)
    : undefined;
  const topologyLabel =
    topology === "mesh"
      ? messages.topologyMesh
      : topology === "relay"
        ? messages.topologyRelay
        : null;

  return (
    <>
      <Dialog open={open} onOpenChange={(next) => (next ? undefined : onToggleMinimize?.())}>
        <DialogContent
          hideClose
          className={cn(
            "left-0 top-0 flex h-dvh max-h-dvh w-screen max-w-none translate-x-0 translate-y-0 flex-col gap-0 overflow-hidden rounded-none border-0 bg-background p-0",
            className,
          )}
        >
          <header className="flex shrink-0 items-start justify-between gap-3 border-b border-border-soft px-4 py-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-6">
            <div className="min-w-0">
              <DialogTitle className="truncate text-base font-semibold text-text-strong">
                {title}
              </DialogTitle>

              <DialogDescription className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-text-subtle">
                {statusLabel ? <span>{statusLabel}</span> : null}
                {elapsedLabel ? <span aria-hidden>·</span> : null}
                {elapsedLabel ? <span>{elapsedLabel}</span> : null}
                {topologyLabel ? <span aria-hidden>·</span> : null}
                {topologyLabel ? <span>{topologyLabel}</span> : null}
              </DialogDescription>

              {subtitle ? <p className="truncate text-xs text-text-subtle">{subtitle}</p> : null}
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <span className="hidden items-center gap-1 text-xs text-text-subtle sm:inline-flex">
                <Users aria-hidden className="h-3.5 w-3.5" />
                {messages.participants(size)}
              </span>

              {hostParticipant ? (
                <span className="hidden items-center gap-1 rounded-full bg-surface-2 px-2 py-1 text-xs text-text-subtle md:inline-flex">
                  <Crown aria-hidden className="h-3.5 w-3.5 text-signal-today" />
                  {hostParticipant.displayName}
                </span>
              ) : null}

              {onToggleMinimize ? (
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label={messages.minimize}
                  title={messages.minimize}
                  onClick={onToggleMinimize}
                  className="rounded-full"
                >
                  <Minimize2 aria-hidden />
                </Button>
              ) : null}
            </div>
          </header>

          {error ? (
            <div
              role="alert"
              className="mx-4 mt-3 flex items-start justify-between gap-3 rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-text-strong sm:mx-6"
            >
              <p className="min-w-0 break-words">{error}</p>

              {onDismissError ? (
                <button
                  type="button"
                  onClick={onDismissError}
                  aria-label={messages.dismissError}
                  className="shrink-0 rounded-full p-1 text-text-subtle hover:bg-surface-2 hover:text-text-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <X aria-hidden className="h-4 w-4" />
                </button>
              ) : null}
            </div>
          ) : null}

          <main className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-4">
            {size === 0 ? (
              <div className="flex h-full min-h-40 flex-col items-center justify-center gap-2 text-center text-sm text-text-subtle">
                <Loader2 aria-hidden className="h-5 w-5 animate-spin" />

                <p>{statusLabel ?? messages.connecting}</p>
              </div>
            ) : (
              <div
                className={cn(
                  "grid h-full min-h-full auto-rows-fr gap-2 sm:gap-3",
                  gridClass(size),
                )}
              >
                {participants.map((participant) => (
                  <CallTile
                    key={participant.userId}
                    participant={{
                      ...participant,
                      isHost: participant.userId === hostUserId || participant.isHost,
                    }}
                    onReport={onReportParticipant}
                    className={size === 1 ? "min-h-[45dvh]" : "min-h-32 sm:min-h-44"}
                  />
                ))}
              </div>
            )}
          </main>

          <footer className="shrink-0 border-t border-border-soft bg-background/95 px-3 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6">
            <CallControls {...controls} />
          </footer>
        </DialogContent>
      </Dialog>

      {reportDialog ? <CallReportDialog {...reportDialog} /> : null}
      {deviceSettings ? <CallDeviceSettings {...deviceSettings} /> : null}
    </>
  );
}
