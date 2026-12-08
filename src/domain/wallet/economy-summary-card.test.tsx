// @vitest-environment jsdom
import { act } from "react";

import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it } from "vitest";

import type { EconomySummary } from "../../types/domain/wallet/economy-summary.js";

import { EconomySummaryCard } from "./economy-summary-card.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const container = document.createElement("div");
document.body.append(container);
const root = createRoot(container);

afterEach(() => act(() => root.render(null)));

const summary: EconomySummary = {
  balanceLabel: "1.234,5 faíscas",
  rbuDailyLabel: "3,00 faíscas",
  rbuTodayReceived: true,
  rbuNotice: "A renda básica é de todos, todos os dias.",
  rpaTotalLabel: "42,00 faíscas",
  rpaNotice: "Títulos de contribuição avaliados no ciclo.",
};

function render(props: Parameters<typeof EconomySummaryCard>[0]) {
  act(() => root.render(<EconomySummaryCard {...props} />));
  return container.textContent ?? "";
}

describe("EconomySummaryCard", () => {
  it("mostra o valor diário, o crédito de hoje e o total do RPA", () => {
    const text = render({ summary });
    expect(text).toContain("3,00 faíscas");
    expect(text).toContain("Você já recebeu o crédito de hoje.");
    expect(text).toContain("42,00 faíscas");
    expect(text).toContain("Títulos de contribuição avaliados no ciclo.");
  });

  it("diz que o crédito do dia ainda vai cair quando não recebeu", () => {
    const text = render({ summary: { ...summary, rbuTodayReceived: false } });
    expect(text).toContain("O crédito de hoje ainda vai cair.");
  });

  it("sem política publicada, o valor diário aparece como travessão", () => {
    const text = render({ summary: { ...summary, rbuDailyLabel: null } });
    expect(text).toContain("—");
  });

  it("erro é explícito e oferece tentar de novo", () => {
    const text = render({ error: true, onRetry: () => {} });
    expect(text).toContain("Não foi possível carregar o resumo da economia.");
    expect(text).toContain("Tentar novamente");
  });
});
