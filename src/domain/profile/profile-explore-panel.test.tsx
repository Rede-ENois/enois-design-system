// @vitest-environment jsdom
import { act } from "react";

import { type Root, createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { defaultMessages } from "../../messages/default-messages.js";

import { ProfileExplorePanel } from "./profile-explore-panel.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const messages = defaultMessages.profileExplorePanel;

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
});

describe("convite do perfil", () => {
  it("oferece Minigames no lugar de Jogos diários", () => {
    act(() =>
      root.render(
        <ProfileExplorePanel minigamesHref="/experiencias" appearanceHref="/marketplace" />,
      ),
    );
    const minigames = host.querySelector('a[href="/experiencias"]');
    expect(minigames?.textContent).toContain(messages.minigames);
    expect(minigames?.textContent).toContain("Minigames");
    expect(host.querySelector('a[href="/jogos-diarios"]')).toBeNull();
    expect(host.textContent).not.toContain("Jogos diários");
    expect(host.querySelector('a[href="/marketplace"]')?.textContent).toContain(
      messages.appearance,
    );
  });
});
