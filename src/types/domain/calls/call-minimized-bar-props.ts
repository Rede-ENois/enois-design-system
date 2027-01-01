export type CallMinimizedBarProps = {
  title: string;
  statusLabel?: string;
  elapsedLabel?: string;
  participantCount: number;
  audioMuted?: boolean;
  videoOff?: boolean;
  onExpand: () => void;
  onHangUp: () => void;
};
