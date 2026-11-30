// @vitest-environment jsdom
import { act } from "react";

import { type Root, createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { defaultMessages } from "../../messages/default-messages.js";
import type { HtmlEditorProps } from "../../types/patterns/html-editor-props.js";

import { HtmlEditor } from "./html-editor.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const messages = defaultMessages.htmlEditor;

describe("HtmlEditor", () => {
  let root: Root;
  let host: HTMLDivElement;

  beforeEach(() => {
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
  });

  afterEach(() => {
    act(() => root.unmount());
    host.remove();
  });

  const baseProps = (overrides: Partial<HtmlEditorProps> = {}): HtmlEditorProps => ({
    id: "pagina",
    value: "<p>Olá</p>",
    onChange: vi.fn(),
    label: "Página",
    description: "HTML e CSS livres.",
    placeholder: "Escreva…",
    emptyPreview: "A prévia aparece aqui.",
    maxLength: 200_000,
    previewClassName: "h-72",
    preview: <iframe title="prévia" />,
    ...overrides,
  });

  const button = (label: string) =>
    Array.from(host.querySelectorAll("button")).find((element) => element.textContent === label) as
      HTMLButtonElement | undefined;

  it("com a prévia ao vivo, o botão alterna o campo pelo quadro", () => {
    act(() => root.render(<HtmlEditor {...baseProps()} />));

    expect(host.querySelector("iframe")).not.toBeNull();
    act(() => button(messages.editHtml)?.click());
    expect(host.querySelector("iframe")).toBeNull();
    act(() => button(messages.preview)?.click());
    expect(host.querySelector("iframe")).not.toBeNull();
  });

  it("sem a prévia ao vivo, não há troca: o campo fica sempre à mão e o quadro vem abaixo", () => {
    act(() => root.render(<HtmlEditor {...baseProps({ livePreview: false })} />));

    expect(button(messages.preview)).toBeUndefined();
    expect(button(messages.editHtml)).toBeUndefined();
    expect(host.querySelector("textarea")).not.toBeNull();
    expect(host.querySelector("iframe")).not.toBeNull();
    expect(host.textContent).toContain(messages.savedPreview);
  });

  it("sem prévia ao vivo e sem texto, mostra o estado vazio", () => {
    act(() => root.render(<HtmlEditor {...baseProps({ livePreview: false, value: "" })} />));

    expect(host.querySelector("iframe")).toBeNull();
    expect(host.textContent).toContain(baseProps().emptyPreview);
  });
});
