// @vitest-environment jsdom
import { act } from "react";

import { type Root, createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DEFAULT_THEME_SETTINGS } from "../../lib/theme/theme-defaults.js";
import { defaultMessages } from "../../messages/default-messages.js";
import type { AccountAppearanceProps } from "../../types/domain/account/account-appearance-props.js";
import { EMPTY_PROFILE_LOOK } from "../../types/lib/theme/profile-look.js";

import { AccountAppearance } from "./account-appearance.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const messages = defaultMessages.accountAppearance;
const appearance = defaultMessages.appearanceDialog;
const look = defaultMessages.profileLookDialog;

let host: HTMLDivElement;
let root: Root;

const render = (props: AccountAppearanceProps) =>
  act(() => root.render(<AccountAppearance {...props} />));
const text = () => host.textContent ?? "";

const appTheme: AccountAppearanceProps["appTheme"] = {
  mode: "light",
  onModeChange: () => {},
  settings: DEFAULT_THEME_SETTINGS,
  onSettingsChange: () => {},
  collectionId: null,
  activeCollection: null,
  onCollectionSelect: () => {},
  onCollectionPreview: () => {},
  widgetBackground: null,
  onWidgetBackgroundChange: () => {},
  pageBackground: null,
  onPageBackgroundChange: () => {},
  onExport: () => {},
  onImport: () => {},
  fileStatus: null,
  onSell: () => {},
};

beforeEach(() => {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

describe("AccountAppearance", () => {
  it("empilha as seções que o app manda, com voltar para a conta", () => {
    render({
      backHref: "/conta",
      appTheme: { ...appTheme, onReset: () => {} },
      profileLook: {
        value: { social: EMPTY_PROFILE_LOOK, professional: EMPTY_PROFILE_LOOK },
        onSave: () => {},
      },
      wellbeing: <p>Pausa e temas</p>,
      notifications: <p>Avisos por e-mail</p>,
      privacy: { revealSensitiveMedia: false, onToggleRevealSensitiveMedia: () => {} },
    });

    expect(host.querySelector("h1")?.textContent).toContain(messages.title);
    expect(host.querySelector("a")?.getAttribute("href")).toBe("/conta");

    for (const heading of [
      messages.appTheme,
      messages.profileLook,
      messages.wellbeing,
      messages.notifications,
      messages.privacy,
    ]) {
      expect(text()).toContain(heading);
    }
    expect(text()).toContain(appearance.collectionsTitle);
    expect(text()).toContain(look.tabSocial);
    expect(text()).toContain("Pausa e temas");
    expect(text()).toContain("Avisos por e-mail");
    expect(text()).toContain(messages.revealSensitiveMedia);
    expect(text()).toContain(appearance.reset);
  });

  it("só mostra as seções com conteúdo, sem buraco", () => {
    render({ backHref: "/conta" });

    const headings = [...host.querySelectorAll("h2")].map((heading) => heading.textContent);
    expect(headings).toEqual([]);
    expect(host.querySelector('[role="switch"]')).toBeNull();
  });

  it("o interruptor de mídia sensível chama quem guarda a preferência", () => {
    const onToggle = vi.fn();
    render({
      backHref: "/conta",
      privacy: { revealSensitiveMedia: false, onToggleRevealSensitiveMedia: onToggle },
    });

    const toggle = host.querySelector('[role="switch"]') as HTMLElement;
    act(() => toggle.click());
    expect(onToggle).toHaveBeenCalledWith(true);
  });
});
