// @vitest-environment jsdom
import { act } from "react";

import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AdminEconomyPanel } from "./admin-economy-panel.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const container = document.createElement("div");
document.body.append(container);
const root = createRoot(container);

afterEach(() => act(() => root.render(null)));

const props: Parameters<typeof AdminEconomyPanel>[0] = {
  status: [
    { label: "Reserva do RBU", value: "120,00 faíscas" },
    { label: "Elegíveis hoje", value: "18" },
  ],
  rpaBudgetLabel: "200,00 faíscas",
  rpaBaseTitleLabel: "10,00 faíscas",
  currentCycle: { id: "rpa-2026W49", state: "SETTLED" },
  domainBudgets: [
    { domain: "PUBLICATIONS", budgetLabel: "28,00", spentLabel: "12,00", unusedLabel: "16,00" },
  ],
};

function render(override: Partial<typeof props> = {}) {
  act(() => root.render(<AdminEconomyPanel {...props} {...override} />));
  return container.textContent ?? "";
}

describe("AdminEconomyPanel", () => {
  it("mostra o status, os parâmetros e o ciclo do RPA", () => {
    const text = render();
    expect(text).toContain("Reserva do RBU");
    expect(text).toContain("120,00 faíscas");
    expect(text).toContain("rpa-2026W49 — Calculado");
    expect(text).toContain("PUBLICATIONS");
    expect(text).toContain("16,00");
  });

  it("sem ciclo calculado, diz isso em vez de sumir", () => {
    const text = render({ currentCycle: null, domainBudgets: [] });
    expect(text).toContain("Nenhum ciclo calculado ainda.");
  });

  it("erro é explícito e chama o retry", () => {
    const onRetry = vi.fn();
    const text = render({ error: true, onRetry });
    expect(text).toContain("Não foi possível carregar o status da economia.");
    const button = Array.from(container.querySelectorAll("button")).find((b) =>
      b.textContent?.includes("Tentar novamente"),
    );
    act(() => button!.dispatchEvent(new MouseEvent("click", { bubbles: true })));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
