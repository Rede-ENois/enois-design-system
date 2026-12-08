// @vitest-environment jsdom
import { act } from "react";

import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it } from "vitest";

import type { EconomyTitle } from "../../types/domain/wallet/economy-title.js";

import { EconomyTitlesList } from "./economy-titles-list.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const container = document.createElement("div");
document.body.append(container);
const root = createRoot(container);

afterEach(() => act(() => root.render(null)));

const titles: EconomyTitle[] = [
  {
    key: "pago-1",
    title: "Publicação recompensada",
    reason: "Gerou conversa de verdade.",
    amountLabel: "5,00 faíscas",
    tone: "growth",
  },
  {
    key: "recusado-1",
    title: "Publicação recusada",
    reason: "Repetiu outro título neste ciclo.",
    amountLabel: "0,00 faíscas",
    tone: "subtle",
  },
];

function render(props: Parameters<typeof EconomyTitlesList>[0]) {
  act(() => root.render(<EconomyTitlesList {...props} />));
  return container.textContent ?? "";
}

describe("EconomyTitlesList", () => {
  it("mostra o título, o motivo e o valor de cada contribuição", () => {
    const text = render({ titles });
    expect(text).toContain("Títulos");
    expect(text).toContain("Publicação recompensada");
    expect(text).toContain("Gerou conversa de verdade.");
    expect(text).toContain("5,00 faíscas");
    expect(text).toContain("Repetiu outro título neste ciclo.");
  });

  it("a legenda acompanha a lista", () => {
    const text = render({ titles, footnote: "Só contribuições avaliadas viram título." });
    expect(text).toContain("Só contribuições avaliadas viram título.");
  });

  it("sem títulos não desenha moldura vazia", () => {
    const text = render({ titles: [], footnote: "legenda" });
    expect(text).not.toContain("Títulos");
    expect(text).not.toContain("legenda");
  });
});
