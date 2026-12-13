// @vitest-environment jsdom
import { act } from "react";

import { type Root, createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { defaultMessages } from "../../messages/default-messages.js";
import type { ProfileLookDialogProps } from "../../types/domain/appearance/profile-look-dialog-props.js";
import { EMPTY_PROFILE_LOOK } from "../../types/lib/theme/profile-look.js";

import { ProfileIdentitySection } from "./profile-identity-section.js";
import { ProfileLookDialog } from "./profile-look-dialog.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const labels = defaultMessages.collectionGrid;

let host: HTMLDivElement;
let root: Root;

const text = () => document.body.textContent ?? "";
const button = (label: string) =>
  [...document.body.querySelectorAll("button")].find((b) => b.textContent?.includes(label));
const tabs = () => [...document.body.querySelectorAll('[role="tab"]')].map((t) => t.textContent);

/** Radix troca de aba no mousedown do gatilho. */
function openTab(label: string) {
  const trigger = [...document.body.querySelectorAll('[role="tab"]')].find(
    (tab) => tab.textContent === label,
  )!;
  act(() => {
    trigger.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, button: 0 }));
  });
}

function render(props: Partial<ProfileLookDialogProps> = {}) {
  act(() =>
    root.render(
      <ProfileLookDialog
        open
        onOpenChange={() => {}}
        value={{ social: EMPTY_PROFILE_LOOK, professional: EMPTY_PROFILE_LOOK }}
        onSave={() => {}}
        {...props}
      />,
    ),
  );
}

const badges = (text: string) =>
  [...document.body.querySelectorAll("span")].filter((span) => span.textContent === text).length;

beforeEach(() => {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

/**
 * Neste diálogo os dois botões do cartão só mexem no rascunho, então não existe "prévia"
 * separada do "em uso": o tema do rascunho é o que está em uso, e nenhum cartão fica em prévia.
 */
describe("ProfileLookDialog", () => {
  it("marca o tema da vitrine como em uso e nenhum como em prévia", () => {
    act(() =>
      root.render(
        <ProfileLookDialog
          open
          onOpenChange={() => {}}
          value={{
            social: { ...EMPTY_PROFILE_LOOK, theme: "arcade-8bit" },
            professional: EMPTY_PROFILE_LOOK,
          }}
          onSave={() => {}}
        />,
      ),
    );

    expect(badges(labels.inUse)).toBe(1);
    expect(badges(labels.previewing)).toBe(0);
  });
});

describe("ProfileLookDialog: identidade e itens (#1356)", () => {
  const identity = (
    <ProfileIdentitySection
      messages={defaultMessages.appearanceDialog}
      profileName="Marina Rocha"
      nameStyle={{ theme: null, font: null, color: null }}
      onNameStyleChange={() => {}}
    />
  );

  it("mostra Identidade e Itens quando quem chama manda o conteúdo", () => {
    render({ identitySlot: identity, itemsSlot: <p>Moldura Saci equipada</p> });

    const look = defaultMessages.profileLookDialog;
    expect(tabs()).toEqual([look.tabSocial, look.tabProfessional, look.tabIdentity, look.tabItems]);

    openTab(look.tabIdentity);
    expect(text()).toContain(defaultMessages.appearanceDialog.nameStyleTitle);
    // A tag de contribuinte só aparece para quem é contribuidor.
    expect(text()).not.toContain(defaultMessages.appearanceDialog.contributorTagTitle);

    openTab(look.tabItems);
    expect(text()).toContain("Moldura Saci equipada");
  });

  it("sem o conteúdo fica só a vitrine, como antes", () => {
    render();

    const look = defaultMessages.profileLookDialog;
    expect(tabs()).toEqual([look.tabSocial, look.tabProfessional]);
    expect(text()).not.toContain(defaultMessages.appearanceDialog.nameStyleTitle);
  });

  it("o Salvar devolve só a vitrine; o estilo do nome grava pela sua própria seção", () => {
    const onSave = vi.fn();
    render({ onSave, identitySlot: identity });

    act(() => button(defaultMessages.profileLookDialog.save)!.click());
    expect(onSave).toHaveBeenCalledWith({
      social: EMPTY_PROFILE_LOOK,
      professional: EMPTY_PROFILE_LOOK,
    });
  });
});
