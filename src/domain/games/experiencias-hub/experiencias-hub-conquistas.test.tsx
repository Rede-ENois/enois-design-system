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
  },
];

const ACHIEVEMENTS: ExperienciasHubProps["achievements"] = [
  {
    id: "PRIMEIRA_PARTIDA",
    title: "Primeira partida",
    description: "Jogue uma partida validada em qualquer minigame.",
    unlocked: true,
    achievedAtLabel: "02/01, 01:30",
  },
  {
    id: "PRIMEIRA_META",
    title: "Primeira meta",
    description: "Bata a meta de pontos de um minigame.",
    unlocked: false,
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

describe("hub de Experiências — conquistas", () => {
  it("mostra progresso, conquista desbloqueada com data e bloqueada", () => {
    render({ items: ITEMS, achievements: ACHIEVEMENTS });
    expect(host.textContent).toContain(messages.achievementsTitle);
    expect(
      host.querySelector('[data-testid="experiencias-achievements-progress"]')?.textContent,
    ).toBe(messages.achievementsProgress(1, 2));
    const first = host.querySelector('[data-testid="experiencias-achievement-PRIMEIRA_PARTIDA"]');
    expect(first?.getAttribute("data-unlocked")).toBe("true");
    expect(first?.textContent).toContain("Primeira partida");
    expect(first?.textContent).toContain("Jogue uma partida validada");
    expect(first?.textContent).toContain(messages.achievementUnlocked);
    expect(first?.textContent).toContain("02/01, 01:30");
    const second = host.querySelector('[data-testid="experiencias-achievement-PRIMEIRA_META"]');
    expect(second?.getAttribute("data-unlocked")).toBe("false");
    expect(second?.textContent).toContain("Primeira meta");
    expect(second?.textContent).toContain(messages.achievementLocked);
    expect(second?.textContent).not.toContain("02/01");
  });

  it("aparece depois das últimas partidas e antes dos filtros", () => {
    render({
      items: ITEMS,
      achievements: ACHIEVEMENTS,
      history: [
        {
          id: "eco-1",
          gameId: "eco",
          title: "Eco",
          href: "/experiencias/eco",
          score: 320,
          playedAtLabel: "02/01, 01:00",
        },
      ],
    });
    const history = host.querySelector('[data-testid="experiencias-history"]');
    const achievements = host.querySelector('[data-testid="experiencias-achievements"]');
    const filters = host.querySelector('[data-testid="experiencias-filters"]');
    expect(history).not.toBeNull();
    expect(
      history!.compareDocumentPosition(achievements!) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      achievements!.compareDocumentPosition(filters!) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("não mostra a seção de conquistas quando está vazia", () => {
    render({ items: ITEMS, achievements: [] });
    expect(host.querySelector('[data-testid="experiencias-achievements"]')).toBeNull();
    expect(host.textContent).not.toContain(messages.achievementsTitle);
  });
});
