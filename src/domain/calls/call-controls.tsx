import {
  Flag,
  Mic,
  MicOff,
  MonitorUp,
  PhoneOff,
  ScreenShareOff,
  Settings,
  Video,
  VideoOff,
} from "lucide-react";

import { cn } from "../../lib/utils.js";
import { useMessages } from "../../messages/messages-context.js";
import type { CallControlsProps } from "../../types/domain/calls/call-controls-props.js";
import { Button } from "../../ui/button.js";

export function CallControls({
  audioMuted,
  videoOff,
  screenSharing = false,
  canShareScreen = false,
  showReport = false,
  onToggleAudio,
  onToggleVideo,
  onToggleScreenShare,
  onOpenSettings,
  onReport,
  onHangUp,
  hangUpLabel,
  hangUpDestructive = true,
}: CallControlsProps) {
  const messages = useMessages().calls;

  return (
    <div
      role="toolbar"
      aria-label={messages.deviceSettings}
      className="flex flex-wrap items-center justify-center gap-2 sm:gap-3"
    >
      <Button
        type="button"
        size="icon"
        variant={audioMuted ? "destructive" : "secondary"}
        aria-label={audioMuted ? messages.toggleUnmute : messages.toggleMute}
        title={audioMuted ? messages.toggleUnmute : messages.toggleMute}
        aria-pressed={audioMuted}
        onClick={onToggleAudio}
        className="h-12 w-12 rounded-full"
      >
        {audioMuted ? <MicOff aria-hidden /> : <Mic aria-hidden />}
      </Button>

      <Button
        type="button"
        size="icon"
        variant={videoOff ? "destructive" : "secondary"}
        aria-label={videoOff ? messages.toggleCamera : messages.toggleCameraOff}
        title={videoOff ? messages.toggleCamera : messages.toggleCameraOff}
        aria-pressed={videoOff}
        onClick={onToggleVideo}
        className="h-12 w-12 rounded-full"
      >
        {videoOff ? <VideoOff aria-hidden /> : <Video aria-hidden />}
      </Button>

      {onToggleScreenShare && canShareScreen ? (
        <Button
          type="button"
          size="icon"
          variant={screenSharing ? "default" : "secondary"}
          aria-label={screenSharing ? messages.stopSharingScreen : messages.shareScreen}
          title={screenSharing ? messages.stopSharingScreen : messages.shareScreen}
          aria-pressed={screenSharing}
          onClick={onToggleScreenShare}
          className="h-12 w-12 rounded-full"
        >
          {screenSharing ? <ScreenShareOff aria-hidden /> : <MonitorUp aria-hidden />}
        </Button>
      ) : null}

      {onOpenSettings ? (
        <Button
          type="button"
          size="icon"
          variant="secondary"
          aria-label={messages.deviceSettings}
          title={messages.deviceSettings}
          onClick={onOpenSettings}
          className="h-12 w-12 rounded-full"
        >
          <Settings aria-hidden />
        </Button>
      ) : null}

      {showReport && onReport ? (
        <Button
          type="button"
          size="icon"
          variant="secondary"
          aria-label={messages.report}
          title={messages.report}
          onClick={onReport}
          className="h-12 w-12 rounded-full"
        >
          <Flag aria-hidden />
        </Button>
      ) : null}

      <Button
        type="button"
        size="icon"
        variant={hangUpDestructive ? "destructive" : "secondary"}
        aria-label={hangUpLabel ?? messages.hangUp}
        title={hangUpLabel ?? messages.hangUp}
        onClick={onHangUp}
        className={cn("h-12 w-12 rounded-full", !hangUpDestructive && "text-destructive")}
      >
        <PhoneOff aria-hidden />
      </Button>
    </div>
  );
}
