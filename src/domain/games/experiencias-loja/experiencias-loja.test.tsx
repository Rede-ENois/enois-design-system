// @vitest-environment jsdom
import { act } from "react";

import { type Root, createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { defaultMessages } from "../../../messages/default-messages.js";
import type { ExperienciasLojaProps } from "../../../types/domain/games/experiencias-loja-props.js";

import { ExperienciasLoja } from "./experiencias-loja.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const messages = defaultMessages.experienciasLoja;

const ITEMS: ExperienciasLojaProps["items"] = [
  {
    id: "taverna_balcao_carvalho",
    name: "Balcão de Carvalho",
    description: "Deixa o balcão da taverna com acabamento em madeira nobre.",
    priceLabel: "15 faíscas",
    owned: false,
  },
  {
    id: "taverna_luminaria",
    name: "Luminária de Ferro",
    description: "Luz quente para o salão.",
    priceLabel: "10 faíscas",
    owned: true,
  },
];

let host: HTMLDivElement;
let root: Root;

function render(props: Partial<ExperienciasLojaProps> = {}) {
  const base: ExperienciasLojaProps = {
    loading: false,
    loadError: false,
    onRetryLoad: vi.fn(),
    items: ITEMS,
    onBuy: vi.fn(),
    ...props,
  };
  act(() => root.render(<ExperienciasLoja {...base} />));
}

beforeEach(() => {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

describe("loja cosmética das experiências", () => {
  it("mostra itens, preço, posse e compra", () => {
    const onBuy = vi.fn();
    render({ onBuy });
    const first = host.querySelector(
      '[data-testid="experiencias-loja-item-taverna_balcao_carvalho"]',
    );
    expect(first?.textContent).toContain("Balcão de Carvalho");
    expect(first?.textContent).toContain("15 faíscas");
    expect(first?.textContent).not.toContain(messages.ownedBadge);
    const buy = host.querySelector<HTMLButtonElement>(
      '[data-testid="experiencias-loja-comprar-taverna_balcao_carvalho"]',
    );
    expect(buy?.disabled).toBe(false);
    expect(buy?.textContent).toContain(messages.buy("15 faíscas"));
    act(() => buy?.click());
    expect(onBuy).toHaveBeenCalledWith("taverna_balcao_carvalho");

    const owned = host.querySelector('[data-testid="experiencias-loja-item-taverna_luminaria"]');
    expect(owned?.textContent).toContain(messages.ownedBadge);
    const ownedButton = host.querySelector<HTMLButtonElement>(
      '[data-testid="experiencias-loja-comprar-taverna_luminaria"]',
    );
    expect(ownedButton?.disabled).toBe(true);
    expect(ownedButton?.textContent).toContain(messages.owned);
  });

  it("desabilita durante a compra e mostra sucesso/erro", () => {
    render({ pendingItemId: "taverna_balcao_carvalho" });
    const pending = host.querySelector<HTMLButtonElement>(
      '[data-testid="experiencias-loja-comprar-taverna_balcao_carvalho"]',
    );
    expect(pending?.disabled).toBe(true);
    expect(pending?.textContent).toContain(messages.buying);

    render({ actionError: "Saldo insuficiente", actionMessage: "Você comprou!" });
    expect(host.querySelector('[data-testid="experiencias-loja-error"]')?.textContent).toContain(
      "Saldo insuficiente",
    );
    expect(host.querySelector('[data-testid="experiencias-loja-success"]')?.textContent).toContain(
      "Você comprou!",
    );
  });

  it("mostra carregamento, erro com retry, vazio e link da carteira", () => {
    const onRetryLoad = vi.fn();
    render({ loading: true, items: [], onRetryLoad });
    expect(host.textContent).toContain(messages.loading);

    render({ loadError: true, items: [], onRetryLoad });
    expect(host.textContent).toContain(messages.loadError);
    const retry = Array.from(host.querySelectorAll("button")).find((button) =>
      button.textContent?.includes(messages.retry),
    );
    act(() => retry?.click());
    expect(onRetryLoad).toHaveBeenCalledTimes(1);

    render({ items: [], walletHref: "/carteira", walletLabel: "12 faíscas" });
    expect(host.textContent).toContain(messages.empty);
    expect(
      host.querySelector('[data-testid="experiencias-loja-wallet"]')?.getAttribute("href"),
    ).toBe("/carteira");
    expect(host.textContent).toContain("12 faíscas");
  });
});
