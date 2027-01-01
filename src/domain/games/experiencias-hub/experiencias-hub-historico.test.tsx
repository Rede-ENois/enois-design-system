// @vitest-environment jsdom
import { act } from "react";

import { type Root, createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { defaultMessages } from "../../../messages/default-messages.js";
import type { ExperienciasHubProps } from "../../../types/domain/games/experiencias-hub-props.js";

import { ExperienciasHub } from "./experiencias-hub.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const messages = defaultMessages.experienciasHub;

const ITEMS: ExperienciasHubProps["items"] = [
  {
    id: "eco",
    title: "Eco",
    category: "Memória",
    tagline: "Repita a sequência",
    description: "Simon de 4 pads.",
    href: "/experiencias/eco",
    tone: "memory",
    bestScore: 0,
    rewardLabel: "Prêmio: 5 faíscas · meta 600",
    riskLabel: "Risco: 2 faíscas por erro",
  },
  {
    id: "na_mosca",
    title: "Na Mosca",
    category: "Precisão",
    tagline: "Acerte moscas",
    description: "Clicker de mirar.",
    href: "/experiencias/na_mosca",
    tone: "aim",
    bestScore: 420,
    rewardLabel: "Prêmio: 5 faíscas · meta 1000",
    riskLabel: "Sem risco de faíscas",
    riskFree: true,
  },
];

let host: HTMLDivElement;
let root: Root;

function render(props: ExperienciasHubProps) {
  act(() => root.render(<ExperienciasHub {...props} />));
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

describe("hub de Experiências — histórico e indicadores", () => {
  it("mostra as últimas partidas com jogo, placar, data e link", () => {
    render({
      items: ITEMS,
      history: [
        {
          id: "eco-1",
          gameId: "eco",
          title: "Eco",
          href: "/experiencias/eco",
          score: 320,
          playedAtLabel: "01/01, 21:40",
        },
        {
          id: "na_mosca-1",
          gameId: "na_mosca",
          title: "Na Mosca",
          href: "/experiencias/na_mosca",
          score: 950,
          playedAtLabel: "01/01, 20:10",
        },
      ],
    });
    const section = host.querySelector('[data-testid="experiencias-history"]');
    expect(section).not.toBeNull();
    expect(host.textContent).toContain(messages.historyTitle);
    const eco = host.querySelector('[data-testid="experiencias-history-eco-1"]');
    expect(eco?.getAttribute("href")).toBe("/experiencias/eco");
    expect(eco?.textContent).toContain("Eco");
    expect(eco?.textContent).toContain(messages.historyScore(320));
    expect(eco?.textContent).toContain("01/01, 21:40");
    const mosca = host.querySelector('[data-testid="experiencias-history-na_mosca-1"]');
    expect(mosca?.textContent).toContain("950 pontos");
    // A seção de histórico vem antes dos filtros e dos cartões.
    const filters = host.querySelector('[data-testid="experiencias-filters"]');
    expect(
      section!.compareDocumentPosition(filters!) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("não mostra a seção de histórico quando está vazia", () => {
    render({ items: ITEMS });
    expect(host.querySelector('[data-testid="experiencias-history"]')).toBeNull();
    expect(host.textContent).not.toContain(messages.historyTitle);
  });

  it("mostra chips de recompensa e de risco ou de jogo sem risco nos cartões", () => {
    render({ items: ITEMS });
    const eco = host.querySelector('[data-testid="experiencias-card-eco"]');
    expect(eco?.textContent).toContain("Prêmio: 5 faíscas · meta 600");
    expect(eco?.textContent).toContain("Risco: 2 faíscas por erro");
    const mosca = host.querySelector('[data-testid="experiencias-card-na_mosca"]');
    expect(mosca?.textContent).toContain("Prêmio: 5 faíscas · meta 1000");
    expect(mosca?.textContent).toContain("Sem risco de faíscas");
    expect(eco?.getAttribute("href")).toBe("/experiencias/eco");
  });
});
