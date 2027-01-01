// @vitest-environment jsdom
import { act } from "react";

import { type Root, createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { defaultMessages } from "../../messages/default-messages.js";
import type { CallControlsProps } from "../../types/domain/calls/call-controls-props.js";
import type { CallParticipantData } from "../../types/domain/calls/call-participant-data.js";

import { CallControls } from "./call-controls.js";
import { CallDeviceSettings } from "./call-device-settings.js";
import { CallIncomingDialog } from "./call-incoming-dialog.js";
import { CallMinimizedBar } from "./call-minimized-bar.js";
import { CallReportDialog } from "./call-report-dialog.js";
import { CallRoom } from "./call-room.js";
import { CallTile } from "./call-tile.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const messages = defaultMessages.calls;
const remote: CallParticipantData = {
  userId: "u2",
  displayName: "Bruno Carvalho",
  audioMuted: true,
  speaking: true,
};
const local: CallParticipantData = {
  userId: "u1",
  displayName: "Ana Souza",
  isLocal: true,
  isHost: true,
  videoOff: true,
};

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

let host: HTMLDivElement;
let root: Root;

const render = async (node: React.ReactNode) => {
  await act(async () => root.render(node));
};

const byLabel = (label: string) =>
  document.body.querySelector<HTMLElement>(`[aria-label="${label}"]`);

const click = async (element: HTMLElement | null) => {
  expect(element).not.toBeNull();
  await act(async () => {
    element?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  });
};

const changeValue = async (
  element: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement | null,
  value: string,
) => {
  expect(element).not.toBeNull();
  const prototype =
    element instanceof HTMLTextAreaElement
      ? HTMLTextAreaElement.prototype
      : element instanceof HTMLSelectElement
        ? HTMLSelectElement.prototype
        : HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(prototype, "value")?.set;
  await act(async () => {
    setter?.call(element, value);
    element?.dispatchEvent(new Event("input", { bubbles: true }));
    element?.dispatchEvent(new Event("change", { bubbles: true }));
  });
};

beforeEach(() => {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});

afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});

describe("CallTile", () => {
  it("shows the avatar, host crown, muted indicator and reports only remote people", async () => {
    const onReport = vi.fn();
    await render(
      <div>
        <CallTile participant={local} onReport={onReport} />
        <CallTile participant={remote} onReport={onReport} />
      </div>,
    );

    expect(host.textContent).toContain("Ana Souza");
    expect(host.textContent).toContain(messages.you);
    expect(byLabel(messages.host)).not.toBeNull();
    expect(byLabel(messages.muted)).not.toBeNull();
    expect(host.querySelectorAll("video")).toHaveLength(0);

    const reportButton = byLabel(messages.reportParticipant("Bruno Carvalho"));
    expect(reportButton).not.toBeNull();
    expect(byLabel(messages.reportParticipant("Ana Souza"))).toBeNull();
    await click(reportButton);
    expect(onReport).toHaveBeenCalledWith("u2");
  });

  it("attaches the media stream to the video and shows the connection state", async () => {
    const stream = {
      getVideoTracks: () => [{ readyState: "live" }],
    } as unknown as MediaStream;
    await render(
      <CallTile participant={{ ...remote, mediaStream: stream, connection: "reconnecting" }} />,
    );

    const video = host.querySelector("video");
    expect(video).not.toBeNull();
    expect(video?.srcObject).toBe(stream);
    expect((video as HTMLVideoElement).muted).toBe(false);
    expect(host.textContent).toContain(messages.participantReconnecting);
  });

  it("renders a local stream muted and mirrored", async () => {
    const stream = {
      getVideoTracks: () => [{ readyState: "live" }],
    } as unknown as MediaStream;
    await render(<CallTile participant={{ ...local, videoOff: false, mediaStream: stream }} />);

    const video = host.querySelector("video");
    expect(video).not.toBeNull();
    expect((video as HTMLVideoElement).muted).toBe(true);
    expect(video?.className).toContain("scale-x-[-1]");
  });

  it("keeps playing an audio-only stream while showing the avatar", async () => {
    const stream = {
      getVideoTracks: () => [],
    } as unknown as MediaStream;
    await render(<CallTile participant={{ ...remote, mediaStream: stream }} />);

    const video = host.querySelector("video");
    expect(video).not.toBeNull();
    expect(video?.srcObject).toBe(stream);
    expect(video?.className).toContain("sr-only");
    expect(host.textContent).toContain("Bruno Carvalho");
  });
});

describe("CallControls", () => {
  it("labels toggles by their current state and fires callbacks", async () => {
    const onToggleAudio = vi.fn();
    const onToggleVideo = vi.fn();
    const onHangUp = vi.fn();
    await render(
      <CallControls
        {...controls}
        audioMuted
        onToggleAudio={onToggleAudio}
        onToggleVideo={onToggleVideo}
        onHangUp={onHangUp}
      />,
    );

    const mic = byLabel(messages.toggleUnmute);
    expect(mic?.getAttribute("aria-pressed")).toBe("true");
    await click(mic);
    expect(onToggleAudio).toHaveBeenCalledTimes(1);

    await click(byLabel(messages.toggleCameraOff));
    expect(onToggleVideo).toHaveBeenCalledTimes(1);

    await click(byLabel(messages.hangUp));
    expect(onHangUp).toHaveBeenCalledTimes(1);
  });

  it("hides screen share when unavailable and shows screen-sharing label when active", async () => {
    await render(
      <CallControls {...controls} canShareScreen={false} onToggleScreenShare={() => undefined} />,
    );
    expect(byLabel(messages.shareScreen)).toBeNull();

    await render(
      <CallControls
        {...controls}
        screenSharing
        onToggleScreenShare={() => undefined}
        audioMuted
        videoOff
      />,
    );
    expect(byLabel(messages.stopSharingScreen)?.getAttribute("aria-pressed")).toBe("true");
  });
});

describe("CallRoom", () => {
  it("renders the title, participants, host and error, and handles minimize/hang up", async () => {
    const onToggleMinimize = vi.fn();
    const onDismissError = vi.fn();
    const onHangUp = vi.fn();
    await render(
      <CallRoom
        open
        title="Tamo junto voz"
        statusLabel="2 na sala"
        elapsedLabel="00:01:02"
        participants={[local, remote]}
        hostUserId="u1"
        topology="mesh"
        controls={{ ...controls, onHangUp }}
        onToggleMinimize={onToggleMinimize}
        error="Falha ao conectar"
        onDismissError={onDismissError}
      />,
    );

    expect(document.body.textContent).toContain("Tamo junto voz");
    expect(document.body.textContent).toContain("00:01:02");
    expect(document.body.textContent).toContain(messages.topologyMesh);
    expect(document.body.textContent).toContain(messages.participants(2));
    expect(document.body.querySelector('[role="alert"]')?.textContent).toContain(
      "Falha ao conectar",
    );

    await click(byLabel(messages.minimize));
    expect(onToggleMinimize).toHaveBeenCalledTimes(1);
    await click(byLabel(messages.hangUp));
    expect(onHangUp).toHaveBeenCalledTimes(1);
    await click(byLabel(messages.dismissError));
    expect(onDismissError).toHaveBeenCalledTimes(1);
  });

  it("shows the waiting state with no participants and the relay topology label", async () => {
    await render(
      <CallRoom
        open
        title="Ligação"
        statusLabel={messages.connecting}
        participants={[]}
        topology="relay"
        controls={controls}
      />,
    );
    expect(document.body.textContent).toContain(messages.connecting);
    expect(document.body.textContent).toContain(messages.topologyRelay);
    expect(document.body.querySelector("[data-call-tile]")).toBeNull();
  });

  it("renders nothing when closed", async () => {
    await render(
      <CallRoom open={false} title="Ligação" participants={[local]} controls={controls} />,
    );
    expect(host.textContent).toBe("");
  });
});

describe("CallIncomingDialog", () => {
  it("shows caller, kind, held call and calls accept/decline", async () => {
    const onAccept = vi.fn();
    const onDecline = vi.fn();
    await render(
      <CallIncomingDialog
        open
        callerName="Bruno Carvalho"
        kind="video"
        heldName="Ana Souza"
        onAccept={onAccept}
        onDecline={onDecline}
      />,
    );

    expect(document.body.textContent).toContain("Bruno Carvalho");
    expect(document.body.textContent).toContain(messages.incomingVideo);
    expect(document.body.textContent).toContain(messages.incomingHeld("Ana Souza"));
    await click(byLabel(messages.accept));
    expect(onAccept).toHaveBeenCalledTimes(1);
    await click(byLabel(messages.decline));
    expect(onDecline).toHaveBeenCalledTimes(1);
  });

  it("shows pending state and error", async () => {
    await render(
      <CallIncomingDialog
        open
        callerName="Ana"
        kind="audio"
        pending
        error="Falha"
        onAccept={() => undefined}
        onDecline={() => undefined}
      />,
    );
    expect(document.body.textContent).toContain(messages.accepting);
    expect(document.body.textContent).toContain(messages.incomingAudio);
    expect(document.body.querySelector('[role="alert"]')?.textContent).toContain("Falha");
    expect(byLabel(messages.accept)?.hasAttribute("disabled")).toBe(true);
  });
});

describe("CallMinimizedBar", () => {
  it("shows status and fires expand and hang up", async () => {
    const onExpand = vi.fn();
    const onHangUp = vi.fn();
    await render(
      <CallMinimizedBar
        title="Ligação"
        statusLabel="Conectado"
        elapsedLabel="00:00:10"
        participantCount={2}
        audioMuted
        videoOff
        onExpand={onExpand}
        onHangUp={onHangUp}
      />,
    );

    expect(host.textContent).toContain("Ligação");
    expect(host.textContent).toContain("2");
    expect(byLabel(messages.muted)).not.toBeNull();
    await click(byLabel(messages.expand));
    expect(onExpand).toHaveBeenCalledTimes(1);
    await click(byLabel(messages.hangUp));
    expect(onHangUp).toHaveBeenCalledTimes(1);
  });
});

describe("CallDeviceSettings", () => {
  it("lists devices, calls selection callbacks and explains unsupported speaker selection", async () => {
    const onSelectMicrophone = vi.fn();
    const onSelectCamera = vi.fn();
    await render(
      <CallDeviceSettings
        open
        onOpenChange={() => undefined}
        microphones={[
          { deviceId: "mic-1", label: "Microfone interno" },
          { deviceId: "mic-2", label: "Headset USB" },
        ]}
        cameras={[]}
        speakers={[{ deviceId: "spk-1", label: "Alto-falante" }]}
        selectedMicrophoneId="mic-1"
        onSelectMicrophone={onSelectMicrophone}
        onSelectCamera={onSelectCamera}
        onSelectSpeaker={() => undefined}
        speakerSelectionSupported={false}
      />,
    );

    expect(document.body.textContent).toContain(messages.devices.none);
    expect(document.body.textContent).toContain(messages.devices.speakerUnsupported);
    const micSelect = document.body.querySelector<HTMLSelectElement>("#call-device-microphone");
    expect(micSelect?.value).toBe("mic-1");
    await changeValue(micSelect, "mic-2");
    expect(onSelectMicrophone).toHaveBeenCalledWith("mic-2");
  });
});

describe("CallReportDialog", () => {
  const reasons = [
    { value: "HARASSMENT", label: "Assédio" },
    { value: "SPAM", label: "Spam" },
  ];
  const people = [
    { userId: "u2", displayName: "Bruno Carvalho" },
    { userId: "u3", displayName: "Camila Nogueira" },
  ];

  it("submits the chosen person, reason and trimmed description", async () => {
    const onSubmit = vi.fn();
    await render(
      <CallReportDialog
        open
        onOpenChange={() => undefined}
        people={people}
        reasons={reasons}
        onSubmit={onSubmit}
      />,
    );

    expect(document.body.textContent).toContain(messages.dialog.title);
    const counter = defaultMessages.charCounter.progress(0, 1200);
    expect(document.body.textContent?.split(counter)).toHaveLength(2);
    const who = document.body.querySelector<HTMLSelectElement>("#call-report-who");
    expect(who?.value).toBe("u2");
    await changeValue(who, "u3");
    await changeValue(
      document.body.querySelector<HTMLSelectElement>("#call-report-reason"),
      "SPAM",
    );
    await changeValue(
      document.body.querySelector<HTMLTextAreaElement>("#call-report-description"),
      "  me ameaçou  ",
    );
    await click(byLabel(messages.dialog.send));
    expect(onSubmit).toHaveBeenCalledWith({
      reportedUserId: "u3",
      reason: "SPAM",
      description: "me ameaçou",
    });
  });

  it("disables sending while the capture is pending or there is nobody to report", async () => {
    const onSubmit = vi.fn();
    await render(
      <CallReportDialog
        open
        onOpenChange={() => undefined}
        people={people}
        reasons={reasons}
        capturePending
        onSubmit={onSubmit}
      />,
    );
    expect(document.body.textContent).toContain(messages.dialog.capturePending);
    expect(byLabel(messages.dialog.send)?.hasAttribute("disabled")).toBe(true);

    await render(
      <CallReportDialog
        open
        onOpenChange={() => undefined}
        people={[]}
        reasons={reasons}
        onSubmit={onSubmit}
      />,
    );
    expect(document.body.textContent).toContain(messages.dialog.whoEmpty);
    expect(byLabel(messages.dialog.send)?.hasAttribute("disabled")).toBe(true);
  });

  it("previews the capture and shows errors", async () => {
    await render(
      <CallReportDialog
        open
        onOpenChange={() => undefined}
        people={people}
        reasons={reasons}
        captureDataUrl="data:image/png;base64,abc"
        error="Você já denunciou esta pessoa."
        onSubmit={() => undefined}
      />,
    );
    expect(document.body.querySelector(`img[alt="${messages.dialog.captureAlt}"]`)).not.toBeNull();
    expect(document.body.querySelector('[role="alert"]')?.textContent).toContain(
      "Você já denunciou esta pessoa.",
    );
  });
});
