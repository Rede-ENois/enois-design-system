// @vitest-environment jsdom
import { act as reactAct, useState } from "react";

import { type Root, createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { defaultMessages } from "../../../messages/default-messages.js";
import { EnoisProvider } from "../../../messages/enois-provider.js";
import type { MediaViewerItem } from "../../../types/domain/post/media-viewer-item.js";

import { MediaGrid } from "./media-grid.js";
import { MediaViewer } from "./media-viewer.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const labels = defaultMessages.mediaViewer;

const image = (id: string, file = `${id}.webp`): MediaViewerItem => ({
  id,
  kind: "image",
  src: `https://cdn.exemplo/${file}`,
});
const video = (id: string, file = `${id}.mp4`): MediaViewerItem => ({
  id,
  kind: "video",
  src: `https://cdn.exemplo/${file}`,
});

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
  vi.spyOn(HTMLMediaElement.prototype, "load").mockImplementation(() => undefined);
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => undefined);
  vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
});

afterEach(() => {
  reactAct(() => root.unmount());
  host.remove();
  document.body.innerHTML = "";
  delete (document as unknown as { fullscreenElement?: Element }).fullscreenElement;
  delete (HTMLElement.prototype as unknown as { requestFullscreen?: unknown }).requestFullscreen;
  delete (document as unknown as { exitFullscreen?: unknown }).exitFullscreen;
  delete (window.screen as unknown as { orientation?: unknown }).orientation;
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function render(ui: React.ReactNode) {
  reactAct(() => root.render(<EnoisProvider>{ui}</EnoisProvider>));
}

const click = (element: Element) => reactAct(() => (element as HTMLElement).click());

const button = (label: string) =>
  [...document.body.querySelectorAll("button")].find((b) => b.getAttribute("aria-label") === label);

const dialog = () => document.querySelector<HTMLElement>('[role="dialog"]');
const imageElement = () =>
  document.querySelector<HTMLImageElement>('[data-testid="media-viewer-image"]');
const videoElement = () =>
  document.querySelector<HTMLVideoElement>('[data-testid="media-viewer-video"]');
const zoomLabel = () =>
  document.querySelector('[data-testid="media-viewer-zoom"]')?.textContent ?? "";
const counter = () =>
  document.querySelector('[data-testid="media-viewer-counter"]')?.textContent ?? "";

function ViewerHarness({
  items,
  initialIndex = 0,
  initialVideoTime = 0,
}: {
  items: MediaViewerItem[];
  initialIndex?: number;
  initialVideoTime?: number;
}) {
  const [open, setOpen] = useState(true);
  return (
    <MediaViewer
      open={open}
      onOpenChange={setOpen}
      items={items}
      initialIndex={initialIndex}
      initialVideoTime={initialVideoTime}
    />
  );
}

function fireTouch(target: Element, type: string, touches: { clientX: number; clientY: number }[]) {
  const event = new Event(type, { bubbles: true, cancelable: true });
  Object.defineProperty(event, "touches", { value: touches });
  reactAct(() => {
    target.dispatchEvent(event);
  });
}

function firePointer(target: Element, type: string, clientX: number, clientY: number) {
  const event = new MouseEvent(type, {
    bubbles: true,
    cancelable: true,
    clientX,
    clientY,
    button: 0,
  });
  reactAct(() => {
    target.dispatchEvent(event);
  });
}

function fireKey(key: string) {
  const target = dialog() ?? document;
  reactAct(() => {
    target.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
  });
}

describe("MediaViewer: zoom e arrasto", () => {
  it("aumenta, diminui, respeita limites e restaura o zoom centralizado", () => {
    render(<ViewerHarness items={[image("a")]} />);

    expect(zoomLabel()).toBe(labels.zoomLevel(100));
    click(button(labels.zoomIn)!);
    expect(zoomLabel()).toBe(labels.zoomLevel(150));
    click(button(labels.zoomIn)!);
    expect(zoomLabel()).toBe(labels.zoomLevel(200));
    click(button(labels.zoomOut)!);
    expect(zoomLabel()).toBe(labels.zoomLevel(150));

    for (let i = 0; i < 10; i += 1) click(button(labels.zoomIn)!);
    expect(zoomLabel()).toBe(labels.zoomLevel(400));
    for (let i = 0; i < 20; i += 1) click(button(labels.zoomOut)!);
    expect(zoomLabel()).toBe(labels.zoomLevel(100));

    click(button(labels.zoomIn)!);
    const zoomedImage = imageElement()!;
    expect(zoomedImage.style.getPropertyValue("--viewer-scale")).toBe("1.5");
    click(button(labels.resetZoom)!);
    expect(zoomLabel()).toBe(labels.zoomLevel(100));
    expect(zoomedImage.style.getPropertyValue("--viewer-scale")).toBe("1");
    expect(zoomedImage.style.getPropertyValue("--viewer-x")).toBe("0px");
    expect(zoomedImage.style.getPropertyValue("--viewer-y")).toBe("0px");
  });

  it("faz zoom com o scroll do mouse", () => {
    render(<ViewerHarness items={[image("a")]} />);
    const stage = document.querySelector('[data-testid="media-viewer-stage"]')!;
    reactAct(() => {
      stage.dispatchEvent(
        new WheelEvent("wheel", { deltaY: -100, bubbles: true, cancelable: true }),
      );
    });
    expect(zoomLabel()).toBe(labels.zoomLevel(150));
    reactAct(() => {
      stage.dispatchEvent(
        new WheelEvent("wheel", { deltaY: 100, bubbles: true, cancelable: true }),
      );
    });
    expect(zoomLabel()).toBe(labels.zoomLevel(100));
  });

  it("arrasta a imagem ampliada sem deixar ela sumir da área visível", () => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
      width: 400,
      height: 300,
      left: 0,
      top: 0,
      right: 400,
      bottom: 300,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    } as DOMRect);
    render(<ViewerHarness items={[image("a")]} />);
    const stage = document.querySelector('[data-testid="media-viewer-stage"]')!;

    // Sem zoom não há arrasto da imagem.
    firePointer(stage, "pointerdown", 100, 100);
    firePointer(stage, "pointermove", 40, 20);
    firePointer(stage, "pointerup", 40, 20);
    expect(imageElement()!.style.getPropertyValue("--viewer-x")).toBe("0px");

    click(button(labels.zoomIn)!);
    click(button(labels.zoomIn)!);
    expect(zoomLabel()).toBe(labels.zoomLevel(200));
    firePointer(stage, "pointerdown", 100, 100);
    firePointer(stage, "pointermove", 150, 80);
    firePointer(stage, "pointerup", 150, 80);
    expect(imageElement()!.style.getPropertyValue("--viewer-x")).toBe("50px");
    expect(imageElement()!.style.getPropertyValue("--viewer-y")).toBe("-20px");

    // Arrasto extremo fica preso no limite (200px / 150px a 200%).
    firePointer(stage, "pointerdown", 100, 100);
    firePointer(stage, "pointermove", 5000, -5000);
    firePointer(stage, "pointerup", 5000, -5000);
    expect(imageElement()!.style.getPropertyValue("--viewer-x")).toBe("200px");
    expect(imageElement()!.style.getPropertyValue("--viewer-y")).toBe("-150px");

    click(button(labels.resetZoom)!);
    expect(imageElement()!.style.getPropertyValue("--viewer-x")).toBe("0px");
    expect(imageElement()!.style.getPropertyValue("--viewer-y")).toBe("0px");
  });

  it("dá zoom por pinça em duas pontas de toque", () => {
    render(<ViewerHarness items={[image("a")]} />);
    const stage = document.querySelector('[data-testid="media-viewer-stage"]')!;
    fireTouch(stage, "touchstart", [
      { clientX: 0, clientY: 0 },
      { clientX: 100, clientY: 0 },
    ]);
    fireTouch(stage, "touchmove", [
      { clientX: 0, clientY: 0 },
      { clientX: 200, clientY: 0 },
    ]);
    expect(zoomLabel()).toBe(labels.zoomLevel(200));
    fireTouch(stage, "touchmove", [
      { clientX: 0, clientY: 0 },
      { clientX: 1000, clientY: 0 },
    ]);
    expect(zoomLabel()).toBe(labels.zoomLevel(400));
    fireTouch(stage, "touchend", []);
  });
});

describe("MediaViewer: carrossel e gesture", () => {
  it("navega com botões, teclado, swipe e indicador de posição, dando a volta", () => {
    render(<ViewerHarness items={[image("a"), image("b"), image("c")]} />);
    expect(counter()).toBe("1/3");
    expect(document.body.textContent).toContain(labels.position(1, 3));

    click(button(labels.next)!);
    expect(counter()).toBe("2/3");
    expect(imageElement()!.getAttribute("src")).toBe("https://cdn.exemplo/b.webp");
    expect(document.body.textContent).toContain(labels.position(2, 3));

    fireKey("ArrowRight");
    expect(counter()).toBe("3/3");
    fireKey("ArrowRight");
    expect(counter()).toBe("1/3");
    fireKey("ArrowLeft");
    expect(counter()).toBe("3/3");

    click(button(labels.previous)!);
    expect(counter()).toBe("2/3");

    const stage = document.querySelector('[data-testid="media-viewer-stage"]')!;
    fireTouch(stage, "touchstart", [{ clientX: 300, clientY: 100 }]);
    fireTouch(stage, "touchmove", [{ clientX: 150, clientY: 105 }]);
    fireTouch(stage, "touchend", []);
    expect(counter()).toBe("3/3");

    const nextStage = document.querySelector('[data-testid="media-viewer-stage"]')!;
    fireTouch(nextStage, "touchstart", [{ clientX: 100, clientY: 100 }]);
    fireTouch(nextStage, "touchmove", [{ clientX: 250, clientY: 100 }]);
    fireTouch(nextStage, "touchend", []);
    expect(counter()).toBe("2/3");
  });

  it("restaura zoom e posição ao trocar de imagem", () => {
    render(<ViewerHarness items={[image("a"), image("b")]} />);
    click(button(labels.zoomIn)!);
    expect(zoomLabel()).toBe(labels.zoomLevel(150));
    click(button(labels.next)!);
    expect(counter()).toBe("2/2");
    expect(zoomLabel()).toBe(labels.zoomLevel(100));
    expect(imageElement()!.style.getPropertyValue("--viewer-x")).toBe("0px");
    click(button(labels.previous)!);
    expect(zoomLabel()).toBe(labels.zoomLevel(100));
  });

  it("com uma mídia só não mostra setas nem contador", () => {
    render(<ViewerHarness items={[image("only")]} />);
    expect(button(labels.next)).toBeUndefined();
    expect(button(labels.previous)).toBeUndefined();
    expect(counter()).toBe("");
  });

  it("na grade, mistura imagens e vídeos na ordem da publicação e abre no item certo", () => {
    const items = [
      { id: "a", cdnUrl: "/uploads/a.webp", mimeType: "image/webp" },
      { id: "v", cdnUrl: "/uploads/v.mp4", mimeType: "video/mp4" },
      { id: "c", cdnUrl: "/uploads/c.webp", mimeType: "image/webp" },
    ];
    render(<MediaGrid items={items} />);

    const openVideo = button(defaultMessages.mediaViewer.openVideo);
    expect(openVideo).not.toBeNull();
    click(openVideo!);
    expect(counter()).toBe("2/3");
    expect(videoElement()!.getAttribute("src")).toBe("/uploads/v.mp4");
    click(button(labels.next)!);
    expect(counter()).toBe("3/3");
    expect(imageElement()!.getAttribute("src")).toBe("/uploads/c.webp");
    click(button(labels.previous)!);
    click(button(labels.previous)!);
    expect(counter()).toBe("1/3");
    expect(imageElement()!.getAttribute("src")).toBe("/uploads/a.webp");
  });

  it("mantém o carrossel restrito às mídias daquela publicação", () => {
    render(
      <>
        <MediaGrid items={[{ id: "one", cdnUrl: "/uploads/one.webp", mimeType: "image/webp" }]} />
        <MediaGrid items={[{ id: "two", cdnUrl: "/uploads/two.webp", mimeType: "image/webp" }]} />
      </>,
    );
    const openButtons = [...document.body.querySelectorAll("button")].filter(
      (b) => b.getAttribute("aria-label") === defaultMessages.mediaGrid.openImage,
    );
    expect(openButtons).toHaveLength(2);
    click(openButtons[1]);
    expect(imageElement()!.getAttribute("src")).toBe("/uploads/two.webp");
    expect(button(labels.next)).toBeUndefined();
    expect(counter()).toBe("");
  });
});

describe("MediaViewer: tela cheia", () => {
  it("usa o fallback visual quando a API Fullscreen não existe e ESC sai do fullscreen antes de fechar", () => {
    render(<ViewerHarness items={[image("a")]} />);
    click(button(labels.fullscreen)!);
    expect(dialog()!.dataset.fullscreen).toBe("true");
    expect(button(labels.exitFullscreen)).not.toBeNull();
    expect(button(labels.exitFullscreen)!.getAttribute("aria-pressed")).toBe("true");

    fireKey("Escape");
    expect(dialog()).not.toBeNull();
    expect(dialog()!.dataset.fullscreen).toBe("false");
    expect(button(labels.fullscreen)).not.toBeNull();

    fireKey("Escape");
    expect(dialog()).toBeNull();
  });

  it("usa a API Fullscreen nativa quando disponível e restaura o estado ao sair", async () => {
    const request = vi.fn(function (this: HTMLElement) {
      Object.defineProperty(document, "fullscreenElement", { configurable: true, value: this });
      document.dispatchEvent(new Event("fullscreenchange"));
      return Promise.resolve();
    });
    const exit = vi.fn(() => {
      Object.defineProperty(document, "fullscreenElement", { configurable: true, value: null });
      document.dispatchEvent(new Event("fullscreenchange"));
      return Promise.resolve();
    });
    Object.defineProperty(HTMLElement.prototype, "requestFullscreen", {
      configurable: true,
      value: request,
    });
    Object.defineProperty(document, "exitFullscreen", { configurable: true, value: exit });

    render(<ViewerHarness items={[image("a")]} />);
    click(button(labels.fullscreen)!);
    expect(request).toHaveBeenCalledOnce();
    expect(dialog()!.dataset.fullscreen).toBe("true");

    click(button(labels.exitFullscreen)!);
    expect(exit).toHaveBeenCalledOnce();
    expect(dialog()!.dataset.fullscreen).toBe("false");

    click(button(labels.fullscreen)!);
    expect(request).toHaveBeenCalledTimes(2);
    fireKey("Escape");
    expect(exit).toHaveBeenCalledTimes(2);
    expect(dialog()).not.toBeNull();
  });

  it("fecha pelo botão de fechar e restaura a tela anterior", () => {
    render(<ViewerHarness items={[image("a")]} />);
    expect(dialog()).not.toBeNull();
    click(button(labels.close)!);
    expect(dialog()).toBeNull();
  });

  it("mantém o botão de fechar clicável fora da faixa decorativa sem ponteiro", () => {
    render(<ViewerHarness items={[image("a")]} />);
    const close = button(labels.close)!;
    expect(close.className).toContain("pointer-events-auto");
  });

  it("tira o translate de centralização em tela cheia nativa e restaura ao sair", async () => {
    const request = vi.fn(function (this: HTMLElement) {
      Object.defineProperty(document, "fullscreenElement", { configurable: true, value: this });
      document.dispatchEvent(new Event("fullscreenchange"));
      return Promise.resolve();
    });
    const exit = vi.fn(() => {
      Object.defineProperty(document, "fullscreenElement", { configurable: true, value: null });
      document.dispatchEvent(new Event("fullscreenchange"));
      return Promise.resolve();
    });
    Object.defineProperty(HTMLElement.prototype, "requestFullscreen", {
      configurable: true,
      value: request,
    });
    Object.defineProperty(document, "exitFullscreen", { configurable: true, value: exit });

    render(<ViewerHarness items={[image("a")]} />);
    click(button(labels.fullscreen)!);

    expect(dialog()!.className).toContain("translate-x-0");
    expect(dialog()!.className).toContain("translate-y-0");
    expect(dialog()!.className).not.toContain("translate-x-[-50%]");
    expect(dialog()!.className).not.toContain("translate-y-[-50%]");

    click(button(labels.exitFullscreen)!);
    expect(dialog()!.className).toContain("translate-x-[-50%]");
    expect(dialog()!.className).toContain("translate-y-[-50%]");
  });

  it("no fallback visual de tela cheia o palco ocupa a tela inteira e volta ao sair", () => {
    render(<ViewerHarness items={[image("a")]} />);
    const surface = () => document.querySelector('[data-testid="media-viewer-surface"]')!;
    expect(surface().className).toContain("pb-20");

    click(button(labels.fullscreen)!);
    expect(dialog()!.dataset.fullscreen).toBe("true");
    expect(surface().className).toContain("p-0");
    expect(surface().className).not.toContain("pb-20");

    click(button(labels.exitFullscreen)!);
    expect(dialog()!.dataset.fullscreen).toBe("false");
    expect(surface().className).toContain("pb-20");
  });

  it("fecha pelo botão mesmo saindo do fallback de tela cheia", () => {
    render(<ViewerHarness items={[image("a")]} />);
    click(button(labels.fullscreen)!);
    expect(dialog()!.dataset.fullscreen).toBe("true");

    click(button(labels.close)!);
    expect(dialog()).toBeNull();
  });
});

describe("MediaViewer: modo landscape", () => {
  it("alterna o modo landscape da imagem, mantém o zoom e devolve ao modo original", () => {
    const lock = vi.fn().mockResolvedValue(undefined);
    const unlock = vi.fn();
    Object.defineProperty(window.screen, "orientation", {
      configurable: true,
      value: { lock, unlock },
    });
    render(<ViewerHarness items={[image("a")]} />);

    click(button(labels.landscape)!);
    expect(dialog()!.dataset.landscape).toBe("true");
    expect(button(labels.exitLandscape)!.getAttribute("aria-pressed")).toBe("true");
    expect(lock).toHaveBeenCalledWith("landscape");

    click(button(labels.zoomIn)!);
    expect(zoomLabel()).toBe(labels.zoomLevel(150));

    click(button(labels.exitLandscape)!);
    expect(dialog()!.dataset.landscape).toBe("false");
    expect(unlock).toHaveBeenCalled();
    expect(button(labels.landscape)!.getAttribute("aria-pressed")).toBe("false");
  });

  it("funciona sem Screen Orientation API (fallback pela própria interface)", () => {
    render(<ViewerHarness items={[image("a")]} />);
    click(button(labels.landscape)!);
    expect(dialog()!.dataset.landscape).toBe("true");
    click(button(labels.exitLandscape)!);
    expect(dialog()!.dataset.landscape).toBe("false");
  });

  it("preserva o vídeo e o estado de reprodução ao entrar e sair do landscape", () => {
    render(<ViewerHarness items={[video("v")]} />);
    const before = videoElement()!;
    const playCalls = (HTMLMediaElement.prototype.play as ReturnType<typeof vi.fn>).mock.calls
      .length;
    before.currentTime = 12.5;

    click(button(labels.landscape)!);
    const during = videoElement()!;
    expect(during).toBe(before);
    expect(during.controls).toBe(true);
    expect(during.currentTime).toBe(12.5);
    expect(dialog()!.dataset.landscape).toBe("true");
    expect((HTMLMediaElement.prototype.play as ReturnType<typeof vi.fn>).mock.calls.length).toBe(
      playCalls,
    );

    click(button(labels.exitLandscape)!);
    const after = videoElement()!;
    expect(after).toBe(before);
    expect(after.currentTime).toBe(12.5);
    expect(dialog()!.dataset.landscape).toBe("false");
    expect(button(labels.mute)).not.toBeUndefined();
    expect(button(labels.unmute)).toBeUndefined();
  });
});
