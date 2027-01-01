import { useMessages } from "../../messages/messages-context.js";
import type { CallDeviceSettingsProps } from "../../types/domain/calls/call-device-settings-props.js";
import { Button } from "../../ui/button.js";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../ui/dialog.js";
import { Label } from "../../ui/label.js";
import { Select } from "../../ui/select.js";

export function CallDeviceSettings({
  open,
  onOpenChange,
  microphones,
  cameras,
  speakers,
  selectedMicrophoneId,
  selectedCameraId,
  selectedSpeakerId,
  onSelectMicrophone,
  onSelectCamera,
  onSelectSpeaker,
  speakerSelectionSupported = false,
}: CallDeviceSettingsProps) {
  const messages = useMessages().calls;

  const deviceSelect = (
    id: string,
    label: string,
    devices: CallDeviceSettingsProps["microphones"],
    selected: string | undefined,
    onChange: ((deviceId: string) => void) | undefined,
    disabled = false,
  ) => (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>

      {devices.length === 0 ? (
        <p className="text-xs text-text-subtle">{messages.devices.none}</p>
      ) : (
        <Select
          id={id}
          value={selected ?? devices[0]?.deviceId ?? ""}
          disabled={disabled || !onChange}
          onChange={(event) => onChange?.(event.target.value)}
        >
          {devices.map((device) => (
            <option key={device.deviceId} value={device.deviceId}>
              {device.label}
            </option>
          ))}
        </Select>
      )}
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="z-[80] sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{messages.devices.title}</DialogTitle>

          <DialogDescription>{messages.devices.description}</DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          {deviceSelect(
            "call-device-microphone",
            messages.devices.microphone,
            microphones,
            selectedMicrophoneId,
            onSelectMicrophone,
          )}

          {deviceSelect(
            "call-device-camera",
            messages.devices.camera,
            cameras,
            selectedCameraId,
            onSelectCamera,
          )}

          {deviceSelect(
            "call-device-speaker",
            messages.devices.speaker,
            speakers,
            selectedSpeakerId,
            onSelectSpeaker,
            !speakerSelectionSupported,
          )}

          {!speakerSelectionSupported ? (
            <p className="text-xs text-text-subtle">{messages.devices.speakerUnsupported}</p>
          ) : null}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            className="rounded-full"
            onClick={() => onOpenChange(false)}
          >
            {messages.devices.close}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
