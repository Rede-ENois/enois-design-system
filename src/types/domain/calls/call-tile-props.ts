import type { CallParticipantData } from "./call-participant-data.js";

export type CallTileProps = {
  participant: CallParticipantData;
  onReport?: (userId: string) => void;
  className?: string;
};
