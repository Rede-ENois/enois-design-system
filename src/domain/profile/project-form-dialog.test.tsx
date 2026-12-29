// @vitest-environment jsdom
import { act } from "react";

import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { defaultMessages } from "../../messages/default-messages.js";
import type { ProjectFormDialogProps } from "../../types/domain/profile/project-form-dialog-props.js";

import { ProjectFormDialog } from "./project-form-dialog.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const messages = defaultMessages.projectFormDialog;
let host: HTMLDivElement;
let root: ReturnType<typeof createRoot>;

beforeEach(() => {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  for (const portal of [...document.body.querySelectorAll("[data-radix-portal]")]) portal.remove();
});

function render(props: Partial<ProjectFormDialogProps> = {}) {
  act(() =>
    root.render(
      <ProjectFormDialog open onOpenChange={() => undefined} onSave={() => undefined} {...props} />,
    ),
  );
}

const button = (label: string) =>
  [...document.body.querySelectorAll<HTMLButtonElement>("button")].find(
    (item) => item.textContent?.trim() === label || item.getAttribute("aria-label") === label,
  );

function typeInto(input: HTMLInputElement, value: string) {
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

async function pickFile(file = new File(["x"], "capa.png", { type: "image/png" })) {
  const input = document.body.querySelector<HTMLInputElement>('input[type="file"]')!;
  Object.defineProperty(input, "files", { configurable: true, value: [file] });
  await act(async () => {
    input.dispatchEvent(new Event("change", { bubbles: true }));
  });
  return file;
}

const dialog = () => document.body.querySelector<HTMLElement>('[role="dialog"]')!;

describe("ProjectFormDialog cover", () => {
  it("seeds the edit form, previews the cover and saves the typed URL", () => {
    const onSave = vi.fn();
    render({
      project: {
        title: "RetroWikiOS",
        shortDescription: "Tema retrô",
        description: "Descrição",
        url: "https://exemplo.test/app",
        repoUrl: "https://exemplo.test/repo",
        tags: "css, web",
        category: "WEB",
        slug: "retrowikios",
        cover: "https://cdn.exemplo/capa-antiga.png",
      },
      onSave,
    });

    expect(document.body.textContent).toContain(messages.editTitle);
    expect(
      document.body.querySelector<HTMLInputElement>(`input[placeholder="${messages.title}"]`)
        ?.value,
    ).toBe("RetroWikiOS");
    expect(dialog().querySelector("img")?.getAttribute("src")).toBe(
      "https://cdn.exemplo/capa-antiga.png",
    );

    const urlInput = document.body.querySelector<HTMLInputElement>(
      `input[placeholder="${messages.cover}"]`,
    )!;
    typeInto(urlInput, "https://cdn.exemplo/capa-nova.png");
    expect(dialog().querySelector("img")?.getAttribute("src")).toBe(
      "https://cdn.exemplo/capa-nova.png",
    );

    act(() => button(messages.save)!.click());
    expect(onSave).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        title: "RetroWikiOS",
        slug: "retrowikios",
        cover: "https://cdn.exemplo/capa-nova.png",
      }),
    );
  });

  it("removes the cover without losing the other fields", () => {
    const onSave = vi.fn();
    render({
      project: {
        title: "RetroWikiOS",
        shortDescription: "Tema retrô",
        slug: "retrowikios",
        cover: "https://cdn.exemplo/capa.png",
      },
      onSave,
    });

    act(() => button(messages.removeCover)!.click());

    expect(dialog().querySelector("img")).toBeNull();
    expect(
      document.body.querySelector<HTMLInputElement>(`input[placeholder="${messages.cover}"]`)
        ?.value,
    ).toBe("");

    act(() => button(messages.save)!.click());
    expect(onSave).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ title: "RetroWikiOS", cover: "" }),
    );
  });

  it("uploads a file, shows progress, blocks saving while pending and keeps the returned URL", async () => {
    let finish: (value: string | null) => void = () => undefined;
    const onUploadImage = vi.fn(
      () =>
        new Promise<string | null>((resolve) => {
          finish = resolve;
        }),
    );
    const onSave = vi.fn();
    render({
      project: { title: "RetroWikiOS", slug: "retrowikios" },
      onSave,
      onUploadImage,
    });

    const file = await pickFile();

    expect(onUploadImage).toHaveBeenCalledExactlyOnceWith(file);
    expect(button(messages.uploadingCover)?.disabled).toBe(true);
    expect(button(messages.save)?.disabled).toBe(true);

    await act(async () => {
      finish("https://cdn.exemplo/enviada.png");
      await Promise.resolve();
    });

    expect(dialog().querySelector("img")?.getAttribute("src")).toBe(
      "https://cdn.exemplo/enviada.png",
    );
    expect(button(messages.uploadCover)?.disabled).toBe(false);
    expect(button(messages.save)?.disabled).toBe(false);

    act(() => button(messages.save)!.click());
    expect(onSave).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ title: "RetroWikiOS", cover: "https://cdn.exemplo/enviada.png" }),
    );
  });

  it("keeps the previous cover and form when the upload fails or rejects", async () => {
    const onUploadImage = vi
      .fn<() => Promise<string | null>>()
      .mockResolvedValueOnce(null)
      .mockRejectedValueOnce(new Error("falhou"));
    const onSave = vi.fn();
    render({
      project: {
        title: "RetroWikiOS",
        slug: "retrowikios",
        cover: "https://cdn.exemplo/antiga.png",
      },
      onSave,
      onUploadImage,
    });

    await pickFile();
    expect(dialog().querySelector("img")?.getAttribute("src")).toBe(
      "https://cdn.exemplo/antiga.png",
    );
    expect(button(messages.uploadCover)?.disabled).toBe(false);

    await pickFile();
    expect(dialog().querySelector("img")?.getAttribute("src")).toBe(
      "https://cdn.exemplo/antiga.png",
    );
    expect(button(messages.uploadCover)?.disabled).toBe(false);

    act(() => button(messages.save)!.click());
    expect(onSave).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ cover: "https://cdn.exemplo/antiga.png" }),
    );
  });

  it("ignores an upload that resolves after the dialog closed and reopened", async () => {
    let finish: (value: string | null) => void = () => undefined;
    const onUploadImage = vi.fn(
      () =>
        new Promise<string | null>((resolve) => {
          finish = resolve;
        }),
    );
    render({
      project: { title: "Primeiro", slug: "primeiro" },
      onUploadImage,
    });

    await pickFile();

    act(() =>
      root.render(
        <ProjectFormDialog
          open={false}
          onOpenChange={() => undefined}
          onSave={() => undefined}
          onUploadImage={onUploadImage}
        />,
      ),
    );
    await act(async () => {
      finish("https://cdn.exemplo/tardia.png");
      await Promise.resolve();
    });

    render({
      project: {
        title: "Segundo",
        slug: "segundo",
        cover: "https://cdn.exemplo/segunda.png",
      },
      onUploadImage,
    });

    expect(dialog().querySelector("img")?.getAttribute("src")).toBe(
      "https://cdn.exemplo/segunda.png",
    );
    expect(
      document.body.querySelector<HTMLInputElement>(`input[placeholder="${messages.title}"]`)
        ?.value,
    ).toBe("Segundo");
  });

  it("falls back to the placeholder when the cover preview fails to load but keeps the URL", () => {
    render({
      project: {
        title: "RetroWikiOS",
        slug: "retrowikios",
        cover: "https://cdn.exemplo/quebrada.png",
      },
    });

    const image = dialog().querySelector("img")!;
    act(() => {
      image.dispatchEvent(new Event("error"));
    });

    expect(dialog().querySelector("img")).toBeNull();
    expect(
      document.body.querySelector<HTMLInputElement>(`input[placeholder="${messages.cover}"]`)
        ?.value,
    ).toBe("https://cdn.exemplo/quebrada.png");
  });

  it("hides the upload control when the app does not provide an upload callback", () => {
    render({ project: { title: "RetroWikiOS", slug: "retrowikios" } });

    expect(document.body.querySelector('input[type="file"]')).toBeNull();
    expect(button(messages.uploadCover)).toBeUndefined();
    expect(
      document.body.querySelector<HTMLInputElement>(`input[placeholder="${messages.cover}"]`),
    ).not.toBeNull();
  });
});
