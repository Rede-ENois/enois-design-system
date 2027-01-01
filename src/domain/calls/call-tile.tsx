import { useEffect, useRef } from "react";

import { Crown, Flag, Loader2, MicOff, WifiOff } from "lucide-react";

import { useAdapters } from "../../adapters/adapters-context.js";
import { cn } from "../../lib/utils.js";
import { useMessages } from "../../messages/messages-context.js";
import type { CallTileProps } from "../../types/domain/calls/call-tile-props.js";
import { Avatar, AvatarFallback, AvatarImage } from "../../ui/avatar.js";
import { Button } from "../../ui/button.js";

function initialsOf(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

export function CallTile({ participant, onReport, className }: CallTileProps) {
  const messages = useMessages().calls;
  const { resolveMediaUrl } = useAdapters();
  const videoRef = useRef<HTMLVideoElement>(null);
  const stream = participant.mediaStream ?? null;
  const hasVideo = Boolean(stream?.getVideoTracks().some((track) => track.readyState !== "ended"));
  const showVideo = Boolean(stream) && hasVideo && !participant.videoOff;
  const connection = participant.connection ?? "connected";

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.srcObject = stream;
    return () => {
      if (video.srcObject === stream) video.srcObject = null;
    };
  }, [stream]);

  const avatar = participant.avatarUrl ? resolveMediaUrl(participant.avatarUrl) : undefined;
  const statusLabel =
    connection === "connecting"
      ? messages.participantConnecting
      : connection === "reconnecting"
        ? messages.participantReconnecting
        : connection === "failed"
          ? messages.participantFailed
          : null;

  return (
    <div
      role="group"
      aria-label={participant.displayName}
      data-call-tile={participant.userId}
      className={cn(
        "relative flex min-h-0 min-w-0 items-center justify-center overflow-hidden rounded-2xl border bg-surface-2",
        participant.speaking ? "border-primary ring-2 ring-primary/60" : "border-border-soft",
        connection === "failed" && "border-destructive/60",
        className,
      )}
    >
      {stream ? (
        <video
          ref={videoRef}
          className={cn(
            "h-full w-full bg-black object-cover",
            participant.isLocal && "scale-x-[-1]",
            !showVideo && "sr-only",
          )}
          autoPlay
          playsInline
          muted={Boolean(participant.isLocal)}
          aria-label={participant.displayName}
        />
      ) : null}

      {!showVideo ? (
        <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-surface-2 p-4">
          <Avatar className="h-20 w-20 text-2xl sm:h-24 sm:w-24">
            {avatar ? <AvatarImage src={avatar} alt="" /> : null}
            <AvatarFallback>{initialsOf(participant.displayName)}</AvatarFallback>
          </Avatar>

          {participant.videoOff ? (
            <span className="inline-flex items-center gap-1.5 text-xs text-text-subtle">
              <MicOff aria-hidden className="h-3.5 w-3.5" />
              {messages.cameraOff}
            </span>
          ) : null}
        </div>
      ) : null}

      {statusLabel ? (
        <div
          role="status"
          className="absolute inset-x-0 top-3 mx-auto flex w-fit items-center gap-1.5 rounded-full bg-black/70 px-3 py-1 text-xs font-medium text-white"
        >
          {connection === "failed" ? (
            <WifiOff aria-hidden className="h-3.5 w-3.5" />
          ) : (
            <Loader2 aria-hidden className="h-3.5 w-3.5 animate-spin" />
          )}
          {statusLabel}
        </div>
      ) : null}

      <div className="absolute inset-x-2 bottom-2 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5 rounded-full bg-black/70 px-2.5 py-1 text-xs font-medium text-white">
          {participant.isHost ? (
            <Crown aria-label={messages.host} className="h-3.5 w-3.5 shrink-0 text-signal-today" />
          ) : null}

          <span className="truncate">{participant.displayName}</span>

          {participant.isLocal ? (
            <span className="shrink-0 text-white/70">({messages.you})</span>
          ) : null}

          {participant.audioMuted ? (
            <MicOff aria-label={messages.muted} className="h-3.5 w-3.5 shrink-0 text-signal-love" />
          ) : null}
        </div>

        {onReport && !participant.isLocal ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={messages.reportParticipant(participant.displayName)}
            title={messages.reportParticipant(participant.displayName)}
            onClick={() => onReport(participant.userId)}
            className="h-8 w-8 shrink-0 bg-black/60 text-white hover:bg-black/80 hover:text-white"
          >
            <Flag aria-hidden className="h-3.5 w-3.5" />
          </Button>
        ) : null}
      </div>
    </div>
  );
}
