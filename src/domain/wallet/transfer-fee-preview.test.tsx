// @vitest-environment jsdom
import { act } from "react";

import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it } from "vitest";

import type { WalletTransferFee } from "../../types/domain/wallet/wallet-transfer-fee.js";

import { TransferFeePreview } from "./transfer-fee-preview.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const container = document.createElement("div");
document.body.append(container);
const root = createRoot(container);

afterEach(() => act(() => root.render(null)));

function render(props: Parameters<typeof TransferFeePreview>[0]) {
  act(() => root.render(<TransferFeePreview {...props} />));
  return container.textContent ?? "";
}

const taxed: WalletTransferFee = {
  amountLabel: "50,00 faíscas",
  feeLabel: "1,00 faísca",
  totalLabel: "51,00 faíscas",
  receivedLabel: "50,00 faíscas",
  exempt: false,
  exemptReason: null,
  franchiseLeftLabel: "0,00 faíscas",
};

describe("TransferFeePreview", () => {
  it("mostra valor, taxa, total e o que quem recebe ganha", () => {
    const text = render({ fee: taxed });
    expect(text).toContain("50,00 faíscas");
    expect(text).toContain("1,00 faísca");
    expect(text).toContain("51,00 faíscas");
    expect(text).toContain("Franquia mensal restante: 0,00 faíscas");
  });

  it("isento mostra o motivo no lugar da taxa", () => {
    const text = render({
      fee: {
        ...taxed,
        feeLabel: "0,00",
        totalLabel: "50,00 faíscas",
        exempt: true,
        exemptReason: "Dentro da franquia mensal.",
        franchiseLeftLabel: null,
      },
    });
    expect(text).toContain("Sem taxa");
    expect(text).toContain("Dentro da franquia mensal.");
  });

  it("erro de cálculo aparece, nunca é engolido", () => {
    const text = render({ error: true });
    expect(text).toContain("Não foi possível calcular a taxa agora.");
  });

  it("sem prévia (valor ainda inválido) não desenha nada", () => {
    const text = render({ fee: null });
    expect(text.trim()).toBe("");
  });
});
