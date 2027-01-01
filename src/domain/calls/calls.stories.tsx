import type { Meta, StoryObj } from "@storybook/react-vite";

import type { CallControlsProps } from "../../types/domain/calls/call-controls-props.js";
import type { CallParticipantData } from "../../types/domain/calls/call-participant-data.js";

import { CallControls } from "./call-controls.js";
import { CallDeviceSettings } from "./call-device-settings.js";
import { CallIncomingDialog } from "./call-incoming-dialog.js";
import { CallMinimizedBar } from "./call-minimized-bar.js";
import { CallReportDialog } from "./call-report-dialog.js";
import { CallRoom } from "./call-room.js";

const meta: Meta = {
  title: "Domain/Calls",
};

export default meta;

const people: CallParticipantData[] = [
  {
    userId: "u1",
    displayName: "Ana Souza",
    isLocal: true,
    isHost: true,
    isInitiator: true,
    videoOff: true,
  },
  {
    userId: "u2",
    displayName: "Bruno Carvalho",
    audioMuted: true,
    connection: "connected",
    speaking: true,
  },
  {
    userId: "u3",
    displayName: "Camila Nogueira de Albuquerque e Silva",
    connection: "reconnecting",
    videoOff: true,
  },
];

const controls: CallControlsProps = {
  audioMuted: false,
  videoOff: false,
  canShareScreen: true,
  showReport: true,
  onToggleAudio: () => undefined,
  onToggleVideo: () => undefined,
  onToggleScreenShare: () => undefined,
  onOpenSettings: () => undefined,
  onReport: () => undefined,
  onHangUp: () => undefined,
};

export const RoomSmallMesh: StoryObj = {
  render: () => (
    <CallRoom
      open
      title="Tamo junto voz"
      subtitle="Grupo Estudos"
      statusLabel="3 na sala"
      elapsedLabel="00:12:40"
      participants={people}
      hostUserId="u1"
      topology="mesh"
      controls={controls}
      onToggleMinimize={() => undefined}
    />
  ),
};

export const RoomLargeRelayWithError: StoryObj = {
  render: () => (
    <CallRoom
      open
      title="Tamo junto vídeo"
      statusLabel="Conectando..."
      elapsedLabel="00:00:04"
      participants={[
        ...people,
        { userId: "u4", displayName: "Diego Martins", connection: "connecting" },
        { userId: "u5", displayName: "Elisa Rocha", connection: "failed" },
        { userId: "u6", displayName: "Fábio Lima" },
      ]}
      hostUserId="u1"
      topology="relay"
      controls={{ ...controls, audioMuted: true, videoOff: true }}
      onToggleMinimize={() => undefined}
      error="A conexão com Bruno caiu. Tentando reconectar sem encerrar a chamada."
      onDismissError={() => undefined}
      onReportParticipant={() => undefined}
    />
  ),
};

export const RoomWaiting: StoryObj = {
  render: () => (
    <CallRoom
      open
      title="Ligação com Ana Souza"
      statusLabel="Conectando..."
      participants={[]}
      controls={{ ...controls, showReport: false, canShareScreen: false }}
      onToggleMinimize={() => undefined}
    />
  ),
};

export const IncomingAudio: StoryObj = {
  render: () => (
    <CallIncomingDialog
      open
      callerName="Ana Souza"
      kind="audio"
      onAccept={() => undefined}
      onDecline={() => undefined}
    />
  ),
};

export const IncomingVideoHeldPending: StoryObj = {
  render: () => (
    <CallIncomingDialog
      open
      callerName="Bruno Carvalho"
      kind="video"
      pending
      heldName="Camila Nogueira"
      onAccept={() => undefined}
      onDecline={() => undefined}
    />
  ),
};

export const IncomingError: StoryObj = {
  render: () => (
    <CallIncomingDialog
      open
      callerName="Camila Nogueira de Albuquerque e Silva"
      kind="video"
      error="Não foi possível atender. Tente de novo."
      onAccept={() => undefined}
      onDecline={() => undefined}
    />
  ),
};

export const Minimized: StoryObj = {
  render: () => (
    <div className="h-64 rounded-2xl bg-surface-2 p-4">
      <CallMinimizedBar
        title="Tamo junto voz"
        statusLabel="3 pessoas"
        elapsedLabel="00:04:11"
        participantCount={3}
        audioMuted
        onExpand={() => undefined}
        onHangUp={() => undefined}
      />
    </div>
  ),
};

export const Controls: StoryObj = {
  render: () => (
    <div className="grid gap-6">
      <CallControls {...controls} />
      <CallControls {...controls} audioMuted videoOff screenSharing />
    </div>
  ),
};

export const DeviceSettings: StoryObj = {
  render: () => (
    <CallDeviceSettings
      open
      onOpenChange={() => undefined}
      microphones={[
        { deviceId: "mic-1", label: "Microfone interno" },
        { deviceId: "mic-2", label: "Headset USB" },
      ]}
      cameras={[{ deviceId: "cam-1", label: "Câmera frontal" }]}
      speakers={[
        { deviceId: "spk-1", label: "Alto-falante interno" },
        { deviceId: "spk-2", label: "Headset USB" },
      ]}
      selectedMicrophoneId="mic-2"
      selectedCameraId="cam-1"
      selectedSpeakerId="spk-2"
      onSelectMicrophone={() => undefined}
      onSelectCamera={() => undefined}
      onSelectSpeaker={() => undefined}
      speakerSelectionSupported
    />
  ),
};

const reportPeople = [
  { userId: "u2", displayName: "Bruno Carvalho" },
  { userId: "u3", displayName: "Camila Nogueira" },
];
const reportReasons = [
  { value: "HARASSMENT", label: "Assédio" },
  { value: "SPAM", label: "Spam" },
];

export const ReportDialog: StoryObj = {
  render: () => (
    <CallReportDialog
      open
      onOpenChange={() => undefined}
      people={reportPeople}
      reasons={reportReasons}
      captureDataUrl="data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIzMjAiIGhlaWdodD0iMTgwIj48cmVjdCB3aWR0aD0iMzIwIiBoZWlnaHQ9IjE4MCIgZmlsbD0iIzJhMmEyYSIvPjwvc3ZnPg=="
      onSubmit={() => undefined}
    />
  ),
};

export const ReportDialogPendingCapture: StoryObj = {
  render: () => (
    <CallReportDialog
      open
      onOpenChange={() => undefined}
      people={reportPeople}
      reasons={reportReasons}
      capturePending
      onSubmit={() => undefined}
    />
  ),
};

export const ReportDialogError: StoryObj = {
  render: () => (
    <CallReportDialog
      open
      onOpenChange={() => undefined}
      people={reportPeople}
      reasons={reportReasons}
      error="Você já denunciou esta pessoa nesta chamada."
      onSubmit={() => undefined}
    />
  ),
};
