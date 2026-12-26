// @vitest-environment jsdom
import { act } from "react";

import { type Root, createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { defaultMessages } from "../../messages/default-messages.js";
import type { UploadPipelineState } from "../../types/patterns/image-editor/upload-pipeline-state.js";

import { NsfwFeedback } from "./nsfw-feedback.js";
import { UploadProgress } from "./upload-progress.js";
import { UploadStatus } from "./upload-status.js";

let root: Root;
let host: HTMLElement;

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

describe("upload UI components", () => {
  it("shows accessible upload progress clamped to 0..100", async () => {
    await act(async () => root.render(<UploadProgress value={142} />));
    const bar = document.querySelector('[role="progressbar"]')!;
    expect(bar.getAttribute("aria-valuenow")).toBe("100");
    expect(document.body.textContent).toContain("100%");
    await act(async () => root.render(<UploadProgress value={-5} label="Enviando" />));
    expect(document.querySelector('[role="progressbar"]')!.getAttribute("aria-valuenow")).toBe("0");
  });

  it("renders every pipeline state with its label and retry action", async () => {
    const states: UploadPipelineState[] = [
      "SELECTED",
      "EDITING",
      "PROCESSING",
      "UPLOADING",
      "NSFW_REVIEW",
      "APPROVED",
      "REJECTED",
      "FAILED",
    ];
    for (const state of states) {
      await act(async () =>
        root.render(
          <UploadStatus state={state} error={state === "FAILED" ? "Sem rede" : undefined} />,
        ),
      );
      expect(document.body.textContent).toContain(defaultMessages.uploadStatus.labels[state]);
    }
    const onRetry = vi.fn();
    await act(async () => root.render(<UploadStatus state="FAILED" onRetry={onRetry} />));
    const retry = [...document.body.querySelectorAll("button")].find((button) =>
      button.textContent?.includes(defaultMessages.uploadStatus.retry),
    )!;
    await act(async () => retry.click());
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it("shows NSFW rejection feedback and opens the conduct lesson", async () => {
    const onOpenConductLesson = vi.fn();
    await act(async () => root.render(<NsfwFeedback onOpenConductLesson={onOpenConductLesson} />));
    expect(document.querySelector('[role="alert"]')?.textContent).toContain(
      defaultMessages.nsfwFeedback.title,
    );
    expect(document.body.textContent).toContain(defaultMessages.nsfwFeedback.message);
    const lesson = [...document.body.querySelectorAll("button")].find((button) =>
      button.textContent?.includes(defaultMessages.nsfwFeedback.lesson),
    )!;
    await act(async () => lesson.click());
    expect(onOpenConductLesson).toHaveBeenCalledOnce();
  });
});
