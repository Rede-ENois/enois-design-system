import type { CallParticipantConnection } from "./call-participant-connection.js";

export type CallParticipantData = {
  userId: string;
  displayName: string;
  avatarUrl?: string | null;
  isLocal?: boolean;
  isHost?: boolean;
  isInitiator?: boolean;
  audioMuted?: boolean;
  videoOff?: boolean;
  speaking?: boolean;
  connection?: CallParticipantConnection;
  mediaStream?: MediaStream | null;
};
