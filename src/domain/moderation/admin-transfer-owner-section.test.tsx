// @vitest-environment jsdom
import { act, createElement } from "react";

import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { AdminTransferOwnerSectionProps } from "../../types/domain/moderation/admin-transfer-owner-section-props.js";

import { AdminTransferOwnerSection } from "./admin-transfer-owner-section.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const container = document.createElement("div");
document.body.append(container);
const root = createRoot(container);

afterEach(() => act(() => root.render(null)));

const candidates = [
  {
    userId: "u1",
    username: "ana",
    name: "Ana Souza",
    avatar: null,
    lastLoginLabel: "20/12/2026 09:14",
  },
  { userId: "u2", username: null, name: null, avatar: null, lastLoginLabel: null },
];

function render(overrides: Partial<AdminTransferOwnerSectionProps> = {}) {
  act(() =>
    root.render(
      createElement(AdminTransferOwnerSection, {
        open: true,
        onOpenChange: () => {},
        entityName: "Grupo Teste",
        title: "Passar administração do grupo",
        description: "Escolha o membro ativo que passa a administrar o grupo.",
        reasonLabel: "Motivo (mínimo 10 caracteres)",
        reasonPlaceholder: "Explique por que a administração está sendo passada",
        reasonTooShort: "O motivo precisa de pelo menos 10 caracteres.",
        emptyLabel: "Nenhum outro membro ativo para receber a administração.",
        confirmLabel: "Passar administração",
        cancelLabel: "Cancelar",
        lastLogin: (when: string) => `Último login: ${when}`,
        neverLoggedIn: "Nunca entrou",
        candidates,
        onConfirm: () => {},
        ...overrides,
      }),
    ),
  );
}

function dialog() {
  return document.body.querySelector("[role='dialog']");
}

function button(text: string) {
  return [...(dialog()?.querySelectorAll<HTMLButtonElement>("button") ?? [])].find(
    (node) => node.textContent?.trim() === text,
  );
}

function typeReason(value: string) {
  const input = dialog()?.querySelector<HTMLInputElement>("input");
  act(() => {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
    setter?.call(input, value);
    input?.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

describe("AdminTransferOwnerSection", () => {
  it("lists the candidates with their last login and blocks confirmation without a choice", () => {
    render();
    const html = dialog()?.textContent ?? "";
    expect(html).toContain("Passar administração do grupo");
    expect(html).toContain("Escolha o membro ativo");
    expect(html).toContain("Ana Souza");
    expect(html).toContain("Último login: 20/12/2026 09:14");
    expect(html).toContain("Nunca entrou");
    expect(button("Passar administração")?.disabled).toBe(true);
  });

  it("sends the selected member and the trimmed reason once both are valid", () => {
    const onConfirm = vi.fn();
    render({ onConfirm });

    const candidato = [...(dialog()?.querySelectorAll<HTMLElement>("button") ?? [])].find((node) =>
      node.textContent?.includes("Ana Souza"),
    );
    act(() => candidato?.click());
    typeReason("  dono sem login há meses  ");
    act(() => button("Passar administração")?.click());

    expect(onConfirm).toHaveBeenCalledWith("u1", "dono sem login há meses");
  });

  it("explains when nobody is eligible and shows the error the container reported", () => {
    render({ candidates: [], error: "O dono atual está ativo." });
    const html = dialog()?.textContent ?? "";
    expect(html).toContain("Nenhum outro membro ativo para receber a administração.");
    expect(html).toContain("O dono atual está ativo.");
  });

  it("stays closed when the dialog is not open", () => {
    render({ open: false });
    expect(dialog()).toBeNull();
  });
});
