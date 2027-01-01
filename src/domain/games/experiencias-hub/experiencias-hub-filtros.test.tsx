// @vitest-environment jsdom
import { act } from "react";

import { type Root, createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { defaultMessages } from "../../../messages/default-messages.js";
import type { ExperienciasHubProps } from "../../../types/domain/games/experiencias-hub-props.js";

import { ExperienciasHub } from "./experiencias-hub.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const messages = defaultMessages.experienciasHub;

const ITEMS: ExperienciasHubProps["items"] = [
  {
    id: "na_mosca",
    title: "Na Mosca",
    category: "Precisão",
    tagline: "Acerte moscas",
    description: "Clicker de mirar.",
    href: "/experiencias/na_mosca",
    tone: "aim",
    bestScore: 420,
  },
  {
    id: "eco",
    title: "Eco",
    category: "Memória",
    tagline: "Repita a sequência",
    description: "Simon de 4 pads.",
    href: "/experiencias/eco",
    tone: "memory",
    bestScore: 0,
  },
  {
    id: "empilha",
    title: "Empilha",
    category: "Timing",
    tagline: "Solte o bloco",
    description: "Torre de timing.",
    href: "/experiencias/empilha",
    tone: "timing",
    bestScore: 0,
  },
];

let host: HTMLDivElement;
let root: Root;

function render(props: ExperienciasHubProps) {
  act(() => root.render(<ExperienciasHub {...props} />));
}

const buttonWith = (name: string) =>
  [...host.querySelectorAll("button")].find((button) => button.textContent?.trim() === name);

beforeEach(() => {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

describe("hub de Experiências — filtros e favoritos", () => {
  it("filtra os cartões por categoria e volta para Todas", () => {
    render({ items: ITEMS });
    const filters = host.querySelector('[data-testid="experiencias-filters"]');
    expect(filters?.getAttribute("role")).toBe("group");
    expect(filters?.getAttribute("aria-label")).toBe(messages.filterLabel);
    expect(host.querySelector('[data-testid="experiencias-filter-favorites"]')).toBeNull();
    expect(buttonWith(messages.allCategory)?.getAttribute("aria-pressed")).toBe("true");

    act(() => buttonWith("Precisão")!.click());
    expect(host.querySelector('[data-testid="experiencias-card-na_mosca"]')).not.toBeNull();
    expect(host.querySelector('[data-testid="experiencias-card-eco"]')).toBeNull();
    expect(buttonWith("Precisão")?.getAttribute("aria-pressed")).toBe("true");
    expect(buttonWith(messages.allCategory)?.getAttribute("aria-pressed")).toBe("false");

    act(() => buttonWith("Memória")!.click());
    expect(host.querySelector('[data-testid="experiencias-card-na_mosca"]')).toBeNull();
    expect(host.querySelector('[data-testid="experiencias-card-eco"]')).not.toBeNull();

    act(() => buttonWith(messages.allCategory)!.click());
    expect(host.querySelectorAll('[data-testid^="experiencias-card-"]')).toHaveLength(3);
  });

  it("mostra estrela por cartão, alterna favorito e filtra favoritos", () => {
    const onToggleFavorite = vi.fn();
    render({ items: ITEMS, favorites: ["empilha"], onToggleFavorite });
    const starEmpilha = host.querySelector('[data-testid="experiencias-favorite-empilha"]');
    const starEco = host.querySelector('[data-testid="experiencias-favorite-eco"]');
    expect(starEmpilha?.getAttribute("aria-pressed")).toBe("true");
    expect(starEmpilha?.getAttribute("aria-label")).toBe(messages.favoriteRemove("Empilha"));
    expect(starEco?.getAttribute("aria-pressed")).toBe("false");
    expect(starEco?.getAttribute("aria-label")).toBe(messages.favoriteAdd("Eco"));

    act(() => (starEco as HTMLButtonElement).click());
    expect(onToggleFavorite).toHaveBeenCalledWith("eco");

    // Favorito aparece primeiro na lista completa, sem perder o link do cartão.
    const firstCard = host.querySelector('[data-testid="experiencias-card-empilha"]');
    const otherCard = host.querySelector('[data-testid="experiencias-card-na_mosca"]');
    expect(firstCard?.getAttribute("href")).toBe("/experiencias/empilha");
    expect(
      firstCard!.compareDocumentPosition(otherCard!) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    act(() =>
      host
        .querySelector<HTMLButtonElement>('[data-testid="experiencias-filter-favorites"]')!
        .click(),
    );
    expect(host.querySelector('[data-testid="experiencias-card-empilha"]')).not.toBeNull();
    expect(host.querySelector('[data-testid="experiencias-card-na_mosca"]')).toBeNull();
    expect(host.querySelector('[data-testid="experiencias-card-eco"]')).toBeNull();

    act(() => buttonWith("Timing")!.click());
    expect(host.querySelector('[data-testid="experiencias-card-empilha"]')).not.toBeNull();
    expect(host.querySelector('[data-testid="experiencias-card-eco"]')).toBeNull();
  });

  it("mostra estado vazio no filtro de favoritos quando ninguém foi favoritado", () => {
    const onToggleFavorite = vi.fn();
    render({ items: ITEMS, favorites: [], onToggleFavorite });
    act(() =>
      host
        .querySelector<HTMLButtonElement>('[data-testid="experiencias-filter-favorites"]')!
        .click(),
    );
    expect(host.querySelectorAll('[data-testid^="experiencias-card-"]')).toHaveLength(0);
    const empty = host.querySelector('[data-testid="experiencias-empty"]');
    expect(empty?.getAttribute("role")).toBe("status");
    expect(empty?.textContent).toContain(messages.favoritesEmpty);

    act(() => buttonWith(messages.allCategory)!.click());
    expect(host.querySelectorAll('[data-testid^="experiencias-card-"]')).toHaveLength(3);
  });
});
