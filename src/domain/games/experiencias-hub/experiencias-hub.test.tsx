// @vitest-environment jsdom
import { act } from "react";

import { type Root, createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { defaultMessages } from "../../../messages/default-messages.js";
import type { ExperienciasHubProps } from "../../../types/domain/games/experiencias-hub-props.js";

import { ExperienciasHub } from "./experiencias-hub.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const messages = defaultMessages.experienciasHub;

let host: HTMLDivElement;
let root: Root;

const ITEMS: ExperienciasHubProps["items"] = [
  {
    id: "na_mosca",
    title: "Na Mosca",
    category: "Precisão",
    tagline: "Moscas sem tempo limite",
    description: "Acerte moscas e sobreviva com três vidas.",
    href: "/experiencias/na_mosca",
    tone: "aim",
    bestScore: 420,
  },
  {
    id: "eco",
    title: "Eco",
    category: "Memória",
    tagline: "Repita a sequência",
    description: "Cada erro devolve faíscas ao cofre.",
    href: "/experiencias/eco",
    tone: "memory",
    bestScore: 0,
  },
  {
    id: "empilha",
    title: "Empilha",
    category: "Timing",
    tagline: "Solte o bloco",
    description: "Cada bloco perdido custa faíscas.",
    href: "/experiencias/empilha",
    tone: "timing",
    bestScore: 0,
  },
  {
    id: "anzol",
    title: "Anzol",
    category: "Pesca",
    tagline: "Fisgue na hora certa",
    description: "Cada erro custa faíscas.",
    href: "/experiencias/anzol",
    tone: "fishing",
    bestScore: 0,
  },
  {
    id: "desvia",
    title: "Desvia",
    category: "Ação",
    tagline: "Desvie dos meteoros",
    description: "Cada batida custa faíscas.",
    href: "/experiencias/desvia",
    tone: "dodge",
    bestScore: 0,
  },
];

beforeEach(() => {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => root.render(<ExperienciasHub items={ITEMS} />));
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

describe("hub de Experiências", () => {
  it("mostra título, cartões com links, recordes e chamada para jogar", () => {
    expect(host.textContent).toContain(messages.title);
    expect(host.textContent).toContain(messages.dailyNote);
    const first = host.querySelector('[data-testid="experiencias-card-na_mosca"]');
    const second = host.querySelector('[data-testid="experiencias-card-eco"]');
    expect(first?.getAttribute("href")).toBe("/experiencias/na_mosca");
    expect(second?.getAttribute("href")).toBe("/experiencias/eco");
    expect(first?.textContent).toContain("Na Mosca");
    expect(first?.textContent).toContain(messages.best(420));
    expect(second?.textContent).toContain("Eco");
    expect(second?.textContent).toContain(messages.noBest);
    expect(first?.textContent).toContain(messages.play);
    expect(first?.querySelectorAll("svg").length).toBeGreaterThan(0);
    const anzol = host.querySelector('[data-testid="experiencias-card-anzol"]');
    expect(anzol?.getAttribute("href")).toBe("/experiencias/anzol");
    expect(anzol?.textContent).toContain("Anzol");
    const desvia = host.querySelector('[data-testid="experiencias-card-desvia"]');
    expect(desvia?.getAttribute("href")).toBe("/experiencias/desvia");
    expect(desvia?.textContent).toContain("Desvia");
    expect(host.textContent).not.toContain(messages.highlightsTitle);
  });

  it("mostra os destaques de Palavras e Édraw antes dos cartões das brincadeiras", () => {
    act(() =>
      root.render(
        <ExperienciasHub
          items={ITEMS}
          highlights={[
            {
              id: "palavras",
              title: "Palavras",
              kicker: "Desafio diário",
              description: "Descubra a palavra do dia.",
              cta: "Jogar Palavras",
              href: "/games?categoria=diarios",
              tone: "words",
            },
            {
              id: "edraw",
              title: "Édraw",
              kicker: "Criação coletiva",
              description: "Desenhe no mural coletivo.",
              cta: "Abrir Édraw",
              href: "/games?categoria=edraw",
              tone: "edraw",
            },
          ]}
        />,
      ),
    );

    expect(host.textContent).toContain(messages.highlightsTitle);
    const words = host.querySelector('[data-testid="experiencias-highlight-palavras"]');
    const edraw = host.querySelector('[data-testid="experiencias-highlight-edraw"]');
    expect(words?.getAttribute("href")).toBe("/games?categoria=diarios");
    expect(words?.textContent).toContain("Palavras");
    expect(words?.textContent).toContain("Desafio diário");
    expect(words?.textContent).toContain("Jogar Palavras");
    expect(words?.textContent).toContain(messages.highlightBadge);
    expect(edraw?.getAttribute("href")).toBe("/games?categoria=edraw");
    expect(edraw?.textContent).toContain("Édraw");
    expect(edraw?.textContent).toContain("Criação coletiva");
    expect(edraw?.textContent).toContain("Abrir Édraw");

    const firstCard = host.querySelector('[data-testid="experiencias-card-na_mosca"]');
    expect(firstCard).not.toBeNull();
    expect(
      words!.compareDocumentPosition(firstCard!) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      edraw!.compareDocumentPosition(firstCard!) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });
});
