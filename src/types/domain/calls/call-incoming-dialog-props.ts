export type CallIncomingDialogProps = {
  open: boolean;
  callerName: string;
  callerAvatarUrl?: string | null;
  kind: "audio" | "video";
  pending?: boolean;
  error?: string | null;
  heldName?: string | null;
  onAccept: () => void;
  onDecline: () => void;
};
