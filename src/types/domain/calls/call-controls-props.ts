export type CallControlsProps = {
  audioMuted: boolean;
  videoOff: boolean;
  screenSharing?: boolean;
  canShareScreen?: boolean;
  showReport?: boolean;
  onToggleAudio: () => void;
  onToggleVideo: () => void;
  onToggleScreenShare?: () => void;
  onOpenSettings?: () => void;
  onReport?: () => void;
  onHangUp: () => void;
  hangUpLabel?: string;
  hangUpDestructive?: boolean;
};
