// @vitest-environment jsdom
import { act, createElement } from "react";

import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it } from "vitest";

import type { AdminProfileActionsSectionProps } from "../../types/domain/moderation/admin-profile-actions-section-props.js";

import { AdminProfileActionsSection } from "./admin-profile-actions-section.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const container = document.createElement("div");
document.body.append(container);
const root = createRoot(container);

afterEach(() => act(() => root.render(null)));

const props: AdminProfileActionsSectionProps = {
  profile: { username: "alvo", displayName: "Alvo Teste", activeWarnings: 0 },
  history: [],
  onWarn: async () => true,
  onSanction: async () => true,
  onRevokeWarning: async () => true,
  extraAction: createElement("button", { type: "button" }, "ação extra"),
};

function render(overrides: Partial<AdminProfileActionsSectionProps> = {}) {
  act(() => root.render(createElement(AdminProfileActionsSection, { ...props, ...overrides })));
}

const cartoes = () => [...container.querySelectorAll(".surface-card")];
/** O cartão que pede o motivo é o das ações da conta: é o que tem o campo de texto do motivo. */
const cartaoDoMotivo = () =>
  cartoes().find((cartao) => cartao.querySelector('input[aria-label^="Motivo"]')) ?? cartoes()[0];

describe("AdminProfileActionsSection: slot da ação extra (#459)", () => {
  it("por padrão a ação extra fica junto das ações da conta, no formulário do motivo", () => {
    render();

    const botao = [...container.querySelectorAll("button")].find(
      (item) => item.textContent === "ação extra",
    );
    expect(botao).toBeDefined();
    expect(cartaoDoMotivo()?.contains(botao ?? null)).toBe(true);
  });

  it("em modo próprio, a ação extra ganha um cartão fora do formulário do motivo", () => {
    render({ extraActionSide: "own" });

    const botao = [...container.querySelectorAll("button")].find(
      (item) => item.textContent === "ação extra",
    );
    expect(botao).toBeDefined();
    expect(cartaoDoMotivo()?.contains(botao ?? null)).toBe(false);
    expect(cartoes().some((cartao) => cartao.contains(botao ?? null))).toBe(true);
  });
});
