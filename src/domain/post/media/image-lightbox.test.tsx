// @vitest-environment jsdom
import { act } from "react";

import { type Root, createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { defaultMessages } from "../../../messages/default-messages.js";
import { EnoisProvider } from "../../../messages/enois-provider.js";

import { ImageLightbox } from "./image-lightbox.js";
import { MediaGrid } from "./media-grid.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const labels = defaultMessages.imageLightbox;

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  document.body.innerHTML = "";
});

const trigger = (name: string) => (
  <button type="button" aria-label={name}>
    {name}
  </button>
);

function render(ui: React.ReactNode) {
  act(() => root.render(<EnoisProvider>{ui}</EnoisProvider>));
}

const click = (element: Element) => act(() => (element as HTMLElement).click());

const button = (label: string) =>
  [...document.body.querySelectorAll("button")].find((b) => b.getAttribute("aria-label") === label);

const shownImage = () =>
  document.body.querySelector('[role="dialog"] img')?.getAttribute("src") ?? null;

describe("ImageLightbox: setas entre as imagens da publicação (#1355)", () => {
  const gallery = [
    { id: "a", src: "https://cdn.exemplo/a.webp" },
    { id: "b", src: "https://cdn.exemplo/b.webp" },
    { id: "c", src: "https://cdn.exemplo/c.webp" },
  ];

  it("abre na imagem clicada e caminha com as setas, dando a volta nas pontas", () => {
    render(
      <ImageLightbox src={gallery[1].src} gallery={gallery}>
        {trigger("segunda imagem")}
      </ImageLightbox>,
    );

    expect(button(labels.next)).toBeUndefined();
    click(button("segunda imagem")!);

    expect(shownImage()).toBe(gallery[1].src);

    click(button(labels.next)!);
    expect(shownImage()).toBe(gallery[2].src);

    click(button(labels.next)!);
    expect(shownImage()).toBe(gallery[0].src);

    click(button(labels.previous)!);
    expect(shownImage()).toBe(gallery[2].src);
  });

  it("diz ao leitor de tela em qual imagem está", () => {
    render(
      <ImageLightbox src={gallery[0].src} gallery={gallery}>
        {trigger("primeira imagem")}
      </ImageLightbox>,
    );

    click(button("primeira imagem")!);
    expect(document.body.textContent).toContain(labels.position(1, 3));

    click(button(labels.next)!);
    expect(document.body.textContent).toContain(labels.position(2, 3));
  });

  it("com uma imagem só não mostra setas", () => {
    render(<ImageLightbox src="https://cdn.exemplo/so.webp">{trigger("única")}</ImageLightbox>);

    click(button("única")!);

    expect(shownImage()).toBe("https://cdn.exemplo/so.webp");
    expect(button(labels.next)).toBeUndefined();
    expect(button(labels.previous)).toBeUndefined();
  });

  it("a grade de várias imagens abre a galeria do cartão sem quem chama passar nada", () => {
    const items = gallery.map((item) => ({ ...item, cdnUrl: item.src, mimeType: "image/webp" }));
    render(<MediaGrid items={items} />);

    const openers = [...document.body.querySelectorAll("button")].filter(
      (b) => b.getAttribute("aria-label") === defaultMessages.mediaGrid.openImage,
    );
    expect(openers).toHaveLength(3);

    click(openers[0]);
    click(button(labels.next)!);
    expect(shownImage()).toBe(gallery[1].src);
  });
});
