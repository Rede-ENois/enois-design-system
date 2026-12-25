// @vitest-environment jsdom
import { act } from "react";

import { type Root, createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { defaultMessages } from "../../messages/default-messages.js";

import { InstallPwaBanner } from "./install-pwa-banner.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("InstallPwaBanner", () => {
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

  const messages = defaultMessages.installPwaBanner;

  const render = (layout: "banner" | "popup" = "banner") => {
    const onInstall = vi.fn();
    const onClose = vi.fn();
    act(() =>
      root.render(
        <InstallPwaBanner
          showBanner
          onInstall={onInstall}
          onClose={onClose}
          iosStepsOpen={false}
          onCloseIosSteps={() => {}}
          layout={layout}
        />,
      ),
    );
    return { onInstall, onClose };
  };

  it("no layout popup, mostra o convite como diálogo com o botão que instala direto", () => {
    const { onInstall } = render("popup");

    const dialog = host.querySelector('[role="dialog"]');
    expect(dialog).not.toBeNull();
    expect(dialog?.textContent).toContain(messages.title);
    expect(dialog?.textContent).toContain(messages.popupHint);

    const install = [...host.querySelectorAll("button")].find(
      (button) => button.textContent?.trim() === messages.action,
    );
    expect(install).toBeDefined();
    act(() => install?.click());
    expect(onInstall).toHaveBeenCalledTimes(1);
  });

  it("o X do popup fecha o convite", () => {
    const { onClose } = render("popup");

    const close = host.querySelector(`button[aria-label="${messages.close}"]`);
    act(() => (close as HTMLButtonElement)?.click());
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("sem layout declarado, segue sendo o banner de baixo", () => {
    render("banner");

    expect(host.querySelector('[role="dialog"]')).toBeNull();
    expect(host.querySelector("aside")?.getAttribute("aria-label")).toBe(messages.ariaLabel);
  });
});
