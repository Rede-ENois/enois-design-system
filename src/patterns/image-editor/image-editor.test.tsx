// @vitest-environment jsdom
import { act } from "react";

import { type Root, createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { defaultMessages } from "../../messages/default-messages.js";
import type { ImageEditorDialogProps } from "../../types/patterns/image-editor/image-editor-dialog-props.js";
import type { ImageEditorProps } from "../../types/patterns/image-editor/image-editor-props.js";

import { ImageEditorDialog } from "./image-editor-dialog.js";
import { ImageEditor } from "./image-editor.js";

const messages = defaultMessages.imageEditor;

let root: Root;
let host: HTMLElement;

class StubImage {
  naturalWidth = 200;
  naturalHeight = 100;
  width = 200;
  height = 100;
  crossOrigin = "";
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  set src(value: string) {
    queueMicrotask(() => {
      if (value === "unsupported://image") this.onerror?.();
      else this.onload?.();
    });
  }
}

function fakeContext() {
  return {
    filter: "none",
    strokeStyle: "",
    fillStyle: "",
    lineWidth: 0,
    lineCap: "",
    lineJoin: "",
    font: "",
    textBaseline: "",
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    scale: vi.fn(),
    drawImage: vi.fn(),
    strokeRect: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    stroke: vi.fn(),
    ellipse: vi.fn(),
    fillText: vi.fn(),
    getImageData: (_x: number, _y: number, w: number, h: number) => {
      const data = new Uint8ClampedArray(Math.max(1, w * h * 4));
      for (let i = 0; i < data.length; i += 4) {
        data[i] = 250;
        data[i + 1] = 250;
        data[i + 2] = 250;
        data[i + 3] = 255;
      }
      return { data };
    },
    putImageData: vi.fn(),
  };
}

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("Image", StubImage);
  vi.stubGlobal("URL", {
    ...URL,
    createObjectURL: vi.fn(() => "blob:preview"),
    revokeObjectURL: vi.fn(),
  });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
    fakeContext() as unknown as CanvasRenderingContext2D,
  );
  vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation((callback, type) => {
    callback(new Blob(["final"], { type: type ?? "image/png" }));
  });
  vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue("data:image/png;base64,AAA");
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

async function flush() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

function buttonByText(text: string): HTMLButtonElement {
  const button = [...document.body.querySelectorAll("button")].find(
    (item) => item.textContent?.trim() === text || item.getAttribute("aria-label") === text,
  );
  if (!button) throw new Error(`Botão não encontrado: ${text}`);
  return button;
}

async function openTab(text: string) {
  const tab = buttonByText(text);
  await act(async () => {
    tab.focus();
    tab.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, button: 0 }));
    tab.click();
  });
  await flush();
}

function setNativeValue(element: HTMLInputElement | HTMLSelectElement, value: string) {
  const prototype =
    element instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(prototype, "value")?.set;
  setter?.call(element, value);
  element.dispatchEvent(
    new Event(element instanceof HTMLSelectElement ? "change" : "input", { bubbles: true }),
  );
  element.dispatchEvent(new Event("change", { bubbles: true }));
}

async function renderEditor(props: Partial<ImageEditorProps> = {}) {
  const onCancel = props.onCancel ?? vi.fn();
  const onConfirm = props.onConfirm ?? vi.fn();
  await act(async () => {
    root.render(
      <ImageEditor
        imageSrc="blob:original"
        sourceMimeType="image/png"
        onCancel={onCancel}
        onConfirm={onConfirm}
        {...props}
      />,
    );
  });
  await flush();
  return { onCancel, onConfirm };
}

describe("ImageEditor", () => {
  it("loads the image, exposes crop controls and cancels without uploading", async () => {
    const { onCancel, onConfirm } = await renderEditor();
    expect(document.querySelector('[data-testid="image-editor-stage"]')).not.toBeNull();
    expect(document.body.textContent).toContain(messages.tabs.crop);
    expect(document.body.textContent).toContain(messages.tabs.draw);

    await act(async () => buttonByText(defaultMessages.imageCropper.rotateRight).click());
    expect(buttonByText(messages.undo).disabled).toBe(false);
    await act(async () => buttonByText(messages.cancel).click());
    expect(onCancel).toHaveBeenCalledOnce();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("exports the edited image on confirm and reports upload failures", async () => {
    const onConfirm = vi.fn().mockRejectedValueOnce(new Error("falhou"));
    await renderEditor({ onConfirm });

    await act(async () => buttonByText(messages.confirm).click());
    await flush();

    expect(onConfirm).toHaveBeenCalledOnce();
    expect(onConfirm.mock.calls[0][0]).toBeInstanceOf(Blob);
    expect((onConfirm.mock.calls[0][0] as Blob).type).toBe("image/png");
    expect(document.body.textContent).toContain(messages.saveError);
  });

  it("exports JPEG when the source is an opaque photo and no background was removed", async () => {
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    await renderEditor({ onConfirm, sourceMimeType: "image/jpeg" });
    await act(async () => buttonByText(messages.confirm).click());
    await flush();
    expect((onConfirm.mock.calls[0][0] as Blob).type).toBe("image/jpeg");
  });

  it("removes the background, previews the result and can undo the removal", async () => {
    await renderEditor();
    await openTab(messages.tabs.background);
    await act(async () => buttonByText(defaultMessages.backgroundRemoval.apply).click());
    await flush();

    expect(document.body.textContent).toContain(defaultMessages.backgroundRemoval.applied);
    const workerImage = document.querySelector(
      '[data-testid="image-editor-stage"] img',
    ) as HTMLImageElement;
    expect(workerImage.getAttribute("src")).toBe("data:image/png;base64,AAA");

    await act(async () => buttonByText(defaultMessages.backgroundRemoval.undo).click());
    expect(document.body.textContent).toContain(defaultMessages.backgroundRemoval.apply);
    expect(workerImage.getAttribute("src")).toBe("blob:original");
  });

  it("adds text annotations, updates the history and clears them", async () => {
    await renderEditor();
    await openTab(messages.tabs.draw);
    await act(async () => buttonByText(defaultMessages.drawingToolbar.tools.text).click());
    const textInput = document.body.querySelector(
      'input[placeholder="' + defaultMessages.drawingToolbar.textPlaceholder + '"]',
    ) as HTMLInputElement;
    await act(async () => setNativeValue(textInput, "Atenção"));
    const clear = buttonByText(defaultMessages.drawingToolbar.clear);
    expect(clear.disabled).toBe(true);

    const annotationLayer = document.body.querySelector(
      'div[class*="left-[var(--crop-left)]"] svg',
    ) as SVGSVGElement;
    expect(annotationLayer).not.toBeNull();
    await act(async () => {
      annotationLayer.dispatchEvent(
        new MouseEvent("pointerdown", { bubbles: true, clientX: 10, clientY: 10 }),
      );
      annotationLayer.dispatchEvent(
        new MouseEvent("pointerup", { bubbles: true, clientX: 10, clientY: 10 }),
      );
    });
    expect(buttonByText(defaultMessages.drawingToolbar.clear).disabled).toBe(false);
    expect(annotationLayer.textContent).toContain("Atenção");

    await act(async () => buttonByText(defaultMessages.drawingToolbar.clear).click());
    expect(buttonByText(defaultMessages.drawingToolbar.clear).disabled).toBe(true);
    expect(buttonByText(messages.undo).disabled).toBe(false);
  });

  it("applies adjustments and resets them", async () => {
    await renderEditor();
    await openTab(messages.tabs.adjust);
    const brightness = document.body.querySelector(
      'input[aria-label="' + defaultMessages.imageAdjustmentPanel.brightness + '"]',
    ) as HTMLInputElement;
    const reset = buttonByText(defaultMessages.imageAdjustmentPanel.reset);
    expect(reset.disabled).toBe(true);
    await act(async () => setNativeValue(brightness, "35"));
    expect(brightness.value).toBe("35");
    expect(buttonByText(defaultMessages.imageAdjustmentPanel.reset).disabled).toBe(false);
    await act(async () => buttonByText(defaultMessages.imageAdjustmentPanel.reset).click());
    expect(buttonByText(defaultMessages.imageAdjustmentPanel.reset).disabled).toBe(true);
  });

  it("shows the final preview and returns to editing", async () => {
    await renderEditor();
    await act(async () => buttonByText(messages.preview).click());
    await flush();
    expect(document.body.textContent).toContain(defaultMessages.imagePreview.title);
    expect(
      document.body.querySelector('img[alt="' + defaultMessages.imagePreview.title + '"]'),
    ).not.toBeNull();
    await act(async () => buttonByText(messages.backToEdit).click());
    expect(document.querySelector('[data-testid="image-editor-stage"]')).not.toBeNull();
  });

  it("restores the original state with reset", async () => {
    await renderEditor();
    await act(async () => buttonByText(defaultMessages.imageCropper.rotateRight).click());
    expect(buttonByText(messages.undo).disabled).toBe(false);
    await act(async () => buttonByText(messages.reset).click());
    // Reset empilha o estado original no histórico; desfazer/refazer continuam coerentes.
    expect(buttonByText(messages.undo).disabled).toBe(false);
    await act(async () => buttonByText(messages.undo).click());
    expect(buttonByText(messages.undo).disabled).toBe(false);
  });

  it("explains when the browser cannot decode the selected image", async () => {
    await renderEditor({ imageSrc: "unsupported://image" });
    expect(document.body.textContent).toContain(messages.unsupported);
    expect(buttonByText(messages.confirm).disabled).toBe(true);
  });
});

describe("ImageEditorDialog", () => {
  it("closes on confirm and cancels through the dialog close path", async () => {
    const onOpenChange = vi.fn();
    const onCancel = vi.fn();
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    const props: ImageEditorDialogProps = {
      open: true,
      onOpenChange,
      imageSrc: "blob:original",
      sourceMimeType: "image/png",
      onConfirm,
      onCancel,
    };
    await act(async () => root.render(<ImageEditorDialog {...props} />));
    await flush();
    expect(document.querySelector('[role="dialog"]')).not.toBeNull();

    await act(async () => buttonByText(messages.confirm).click());
    await flush();
    expect(onConfirm).toHaveBeenCalledOnce();
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect(onCancel).not.toHaveBeenCalled();
  });

  it("calls onCancel when the user cancels the addition", async () => {
    const onOpenChange = vi.fn();
    const onCancel = vi.fn();
    await act(async () =>
      root.render(
        <ImageEditorDialog
          open
          onOpenChange={onOpenChange}
          imageSrc="blob:original"
          onConfirm={vi.fn()}
          onCancel={onCancel}
        />,
      ),
    );
    await flush();
    await act(async () => buttonByText(messages.cancel).click());
    expect(onCancel).toHaveBeenCalledOnce();
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
