import type { CallControlsProps } from "./call-controls-props.js";
import type { CallDeviceSettingsProps } from "./call-device-settings-props.js";
import type { CallParticipantData } from "./call-participant-data.js";
import type { CallReportDialogProps } from "./call-report-dialog-props.js";
import type { CallTopology } from "./call-topology.js";

export type CallRoomProps = {
  open: boolean;
  title: string;
  subtitle?: string;
  statusLabel?: string;
  participants: CallParticipantData[];
  hostUserId?: string | null;
  topology?: CallTopology;
  elapsedLabel?: string;
  controls: CallControlsProps;
  minimized?: boolean;
  onToggleMinimize?: () => void;
  error?: string | null;
  onDismissError?: () => void;
  onReportParticipant?: (userId: string) => void;
  reportDialog?: CallReportDialogProps;
  deviceSettings?: CallDeviceSettingsProps;
  className?: string;
};
