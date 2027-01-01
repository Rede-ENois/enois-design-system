import type { CallDeviceOption } from "./call-device-option.js";

export type CallDeviceSettingsProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  microphones: CallDeviceOption[];
  cameras: CallDeviceOption[];
  speakers: CallDeviceOption[];
  selectedMicrophoneId?: string;
  selectedCameraId?: string;
  selectedSpeakerId?: string;
  onSelectMicrophone?: (deviceId: string) => void;
  onSelectCamera?: (deviceId: string) => void;
  onSelectSpeaker?: (deviceId: string) => void;
  speakerSelectionSupported?: boolean;
};
