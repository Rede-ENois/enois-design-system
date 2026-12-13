// @vitest-environment jsdom
import { act } from "react";

import { type Root, createRoot } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { DisputeData } from "../../types/domain/moderation/dispute-data.js";
import type { DisputeInvestigation } from "../../types/domain/moderation/dispute-investigation.js";

import { DisputesSection } from "./disputes-section.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const party = {
  id: "u1",
  username: "vitima",
  name: "Vitima",
  restricted: false,
  hasWallet: true,
  balanceLabel: "98.000 fagulhas",
  balanceLedgerLabel: "98.000 fagulhas",
  activeSanctions: 0,
  contestationsOpened: 1,
  contestationsReceived: 0,
  contestationsUpheld: 0,
  contestationsRejected: 0,
  contestationsPending: 1,
};

const investigation: DisputeInvestigation = {
  sender: party,
  receiver: { ...party, id: "u2", username: "golpista", contestationsReceived: 1 },
  transfer: {
    refId: "p2p_1234567890abcdef",
    senderAmountLabel: "20 faíscas",
    receiverAmountLabel: "20 faíscas",
    message: "compro o jogo",
    feeLabel: null,
    feeExempt: true,
    feeReturned: false,
    alreadyReversed: false,
  },
  report: { id: "rep_1", reason: "SCAM", status: "PENDING", createdAtLabel: "18/10/2026" },
  senderDisputes: [],
  receiverDisputes: [],
  reversal: {
    possible: true,
    amountLabel: "20 faíscas",
    frozen: false,
    receiverBalanceLabel: "108.000 fagulhas",
  },
  inconsistencies: ["O saldo do remetente diverge do ledger."],
};

const dispute: DisputeData = {
  id: "d1",
  amountLabel: "20 faíscas",
  reason: "golpe",
  createdAtLabel: "18/10/2026, 10:30",
  entryRef: "p2p_1234567890abcdef",
  description: "Paguei por um jogo e nunca recebi nada de volta.",
  stateLabel: "Aberta",
};

let root: Root | null = null;

afterEach(() => {
  act(() => root?.unmount());
  root = null;
  document.body.innerHTML = "";
});

function mount(
  disputes: DisputeData[],
  handlers: Partial<Parameters<typeof DisputesSection>[0]> = {},
) {
  const container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  act(() =>
    root!.render(
      <DisputesSection
        loading={false}
        disputes={disputes}
        onUphold={() => {}}
        onReject={() => {}}
        {...handlers}
      />,
    ),
  );
  return container;
}

function click(text: string) {
  const button = [...document.querySelectorAll("button")].find((b) => b.textContent === text);
  if (!button) throw new Error(`sem botão "${text}"`);
  act(() => button.click());
}

function typeNote(value: string) {
  const area = document.querySelector("textarea");
  if (!area) throw new Error("sem nota");
  const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")!.set!;
  act(() => {
    setter.call(area, value);
    area.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

describe("DisputesSection", () => {
  it("não repete a unidade do valor já formatado ('faíscas faíscas')", () => {
    const html = mount([dispute]).innerHTML;
    expect(html).toContain("Transferência de 20 faíscas · motivo: golpe");
    expect(html).not.toContain("faíscas faíscas");
  });

  it("mostra o relato e pede a nota antes de decidir", () => {
    const html = mount([dispute]).innerHTML;
    expect(html).toContain("Paguei por um jogo e nunca recebi nada de volta.");
    expect(html).toContain("Aberta");
    expect(html).toContain("Nota da decisão (obrigatória)");
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*>Procede \(reverter\)/);
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*>Não procede \(punir contestador\)/);
  });

  it("pede a investigação ao abrir e mostra os fatos quando chegam", () => {
    const onOpen = vi.fn();
    mount([{ ...dispute, investigation: null }], { onOpen });
    click("Ver investigação");
    expect(onOpen).toHaveBeenCalledWith("d1");
    expect(document.body.textContent).toContain("Lendo a contestação…");
  });

  it("mostra os dois lados, a transferência, a denúncia e a reversão", () => {
    mount([{ ...dispute, investigation }]);
    click("Ver investigação");
    const text = document.body.textContent ?? "";
    expect(text).toContain("Quem mandou");
    expect(text).toContain("@golpista");
    expect(text).toContain("Saiu 20 faíscas · entrou 20 faíscas");
    expect(text).toContain("Recado: compro o jogo");
    expect(text).toContain("SCAM · PENDING");
    expect(text).toContain("A conta que recebeu devolve 20 faíscas");
    expect(text).toContain("O saldo do remetente diverge do ledger.");
    expect(text).toContain("não um veredito");
  });

  it("avisa quando a devolução não é possível agora", () => {
    mount([
      {
        ...dispute,
        investigation: {
          ...investigation,
          reversal: {
            ...investigation.reversal,
            possible: false,
            receiverBalanceLabel: "3 faíscas",
          },
        },
      },
    ]);
    click("Ver investigação");
    expect(document.body.textContent).toContain("Não dá para devolver agora");
  });

  it("com a reversão já lançada, as decisões ficam bloqueadas", () => {
    mount([
      {
        ...dispute,
        investigation: {
          ...investigation,
          reversal: { ...investigation.reversal, frozen: true, possible: false },
        },
      },
    ]);
    typeNote("Reversão feita por outro admin antes.");
    const uphold = [...document.querySelectorAll("button")].find(
      (b) => b.textContent === "Procede (reverter)",
    );
    expect(uphold?.disabled).toBe(true);
    click("Ver investigação");
    expect(document.body.textContent).toContain("A reversão já foi feita");
  });

  it("só confirma a decisão com nota e chama o callback com ela", () => {
    const onUphold = vi.fn();
    mount([{ ...dispute, investigation }], { onUphold });
    typeNote("curta");
    expect(document.body.textContent).toContain("Escreve pelo menos 10 caracteres");

    typeNote("Recebedor não entregou o serviço.");
    click("Procede (reverter)");
    expect(document.body.textContent).toContain("Deferir a contestação?");
    click("Confirmar");
    expect(onUphold).toHaveBeenCalledWith("d1", "Recebedor não entregou o serviço.");
  });

  it("deixa em investigação sem decidir", () => {
    const onInvestigate = vi.fn();
    mount([dispute], { onInvestigate });
    click("Deixar em investigação");
    expect(onInvestigate).toHaveBeenCalledWith("d1");
  });
});
