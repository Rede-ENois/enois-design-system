// @vitest-environment jsdom
import { act } from "react";

import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it } from "vitest";

import type { EconomyReward } from "../../types/domain/wallet/economy-reward.js";

import { EconomyRewardsList } from "./economy-rewards-list.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const container = document.createElement("div");
document.body.append(container);
const root = createRoot(container);

afterEach(() => act(() => root.render(null)));

const rewards: EconomyReward[] = [
  {
    kind: "rbu",
    title: "Renda básica de 04/12",
    reason: "Direito de todos os dias.",
    amountLabel: "3,00 faíscas",
    dateLabel: "04/12/2026",
  },
  {
    kind: "rpa",
    title: "Publicação recompensada",
    reason: "Gerou conversa de verdade.",
    amountLabel: "5,00 faíscas",
    dateLabel: "03/12/2026",
  },
];

function render(props: Parameters<typeof EconomyRewardsList>[0]) {
  act(() => root.render(<EconomyRewardsList {...props} />));
  return container.textContent ?? "";
}

describe("EconomyRewardsList", () => {
  it("cada recebimento traz o tipo e o motivo", () => {
    const text = render({ rewards });
    expect(text).toContain("Renda básica");
    expect(text).toContain("Motivo: Direito de todos os dias.");
    expect(text).toContain("Contribuição");
    expect(text).toContain("Motivo: Gerou conversa de verdade.");
  });

  it("lista vazia explica o que são os recebimentos", () => {
    const text = render({ rewards: [] });
    expect(text).toContain("Nenhum recebimento registrado.");
  });

  it("esconde o resto e oferece mostrar mais", () => {
    const many = Array.from({ length: 10 }, (_, i) => ({ ...rewards[0], title: `Dia ${i}` }));
    const text = render({ rewards: many, limit: 4 });
    expect(text).toContain("Mostrar mais 6 recebimento(s)");
    expect(text).not.toContain("Dia 9");
  });

  it("erro é explícito", () => {
    const text = render({ error: true });
    expect(text).toContain("Não foi possível carregar o resumo da economia.");
  });
});
