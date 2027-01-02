// @vitest-environment jsdom
import { act } from "react";

import { type Root, createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { defaultMessages } from "../../../messages/default-messages.js";
import type { MinaProps } from "../../../types/domain/games/mina-props.js";
import type { MinaState } from "../../../types/domain/games/mina-state.js";

import { MinaIdle } from "./mina.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const messages = defaultMessages.mina;

const STATE: MinaState = {
  game: "mina",
  version: 1,
  servidorEm: 1_700_000_000_000,
  ultimaSincronizacao: 1_700_000_000_000,
  minerio: 100,
  minerioPorHora: 180,
  cristais: 0,
  profundidade: 4,
  profundidadeMax: 50,
  poderPorClique: 2,
  bonusPercentual: 100,
  producaoLimitadaOffline: false,
  chefeHp: 0,
  chefeMaxHp: 0,
  melhorias: [
    {
      id: "picareta",
      nivel: 2,
      nivelMax: 20,
      proximoCusto: 23,
      usaCristais: false,
      desbloqueada: true,
      requisitoProfundidade: 0,
      producaoPorHora: 0,
    },
    {
      id: "aprendiz",
      nivel: 1,
      nivelMax: 25,
      proximoCusto: 47,
      usaCristais: false,
      desbloqueada: true,
      requisitoProfundidade: 0,
      producaoPorHora: 180,
    },
    {
      id: "duende",
      nivel: 0,
      nivelMax: 15,
      proximoCusto: 300,
      usaCristais: false,
      desbloqueada: false,
      requisitoProfundidade: 5,
      producaoPorHora: 0,
    },
    {
      id: "forja",
      nivel: 0,
      nivelMax: 10,
      proximoCusto: 1,
      usaCristais: true,
      desbloqueada: true,
      requisitoProfundidade: 0,
      producaoPorHora: 0,
    },
  ],
  reliquias: [],
  marcos: [
    {
      id: "profundidade_5",
      profundidade: 5,
      recompensaMf: 2000,
      alcancado: true,
      resgatado: false,
    },
    {
      id: "profundidade_10",
      profundidade: 10,
      recompensaMf: 3000,
      alcancado: false,
      resgatado: false,
    },
    {
      id: "profundidade_20",
      profundidade: 20,
      recompensaMf: 5000,
      alcancado: false,
      resgatado: true,
    },
  ],
};

let host: HTMLDivElement;
let root: Root;

function baseProps(overrides: Partial<MinaProps> = {}): MinaProps {
  return {
    loading: false,
    loadError: false,
    onRetryLoad: vi.fn(),
    state: STATE,
    onMine: vi.fn(),
    onHitBoss: vi.fn(),
    onImprove: vi.fn(),
    onDig: vi.fn(),
    onClaim: vi.fn(),
    ...overrides,
  };
}

function render(props: Partial<MinaProps> = {}) {
  act(() => root.render(<MinaIdle {...baseProps(props)} />));
}

function button(testId: string): HTMLButtonElement {
  const found = host.querySelector<HTMLButtonElement>(`[data-testid="${testId}"]`);
  if (!found) throw new Error(`botão ${testId} não encontrado`);
  return found;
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

describe("Mina Infinita — view", () => {
  it("mostra recursos, minera, melhora, escava e resgata marcos", () => {
    const onMine = vi.fn();
    const onImprove = vi.fn();
    const onDig = vi.fn();
    const onClaim = vi.fn();
    render({ onMine, onImprove, onDig, onClaim });

    const text = host.textContent ?? "";
    expect(text).toContain(messages.title);
    expect(host.querySelector('[data-testid="mina-minerio"]')?.textContent).toContain("100");
    expect(host.querySelector('[data-testid="mina-minerio"]')?.textContent).toContain("+180/h");
    expect(host.querySelector('[data-testid="mina-profundidade"]')?.textContent).toContain(
      messages.depthLabel(4, 50),
    );
    expect(text).toContain(messages.clickPower(2));

    act(() => button("mina-minerar").click());
    expect(onMine).toHaveBeenCalledWith(1);
    expect(host.querySelector('[data-testid="mina-ganho"]')?.textContent).toContain("+2");

    act(() => button("mina-melhorar-aprendiz").click());
    expect(onImprove).toHaveBeenCalledWith("aprendiz");
    expect(button("mina-melhorar-duende").disabled).toBe(true);
    expect(host.querySelector('[data-testid="mina-melhoria-duende"]')?.textContent).toContain(
      messages.improvementLocked(5),
    );
    expect(button("mina-melhorar-forja").disabled).toBe(true);
    expect(host.querySelector('[data-testid="mina-melhoria-forja"]')?.textContent).toContain(
      messages.crystalCost(1),
    );

    expect(button("mina-escavar").textContent).toContain(messages.digCost(61));
    act(() => button("mina-escavar").click());
    expect(onDig).toHaveBeenCalledTimes(1);

    expect(button("mina-resgatar-profundidade_10").disabled).toBe(true);
    expect(button("mina-resgatar-profundidade_20").disabled).toBe(true);
    expect(button("mina-resgatar-profundidade_20").textContent).toContain(messages.claimed);
    act(() => button("mina-resgatar-profundidade_5").click());
    expect(onClaim).toHaveBeenCalledWith("profundidade_5");
    expect(host.querySelector('[data-testid="mina-reliquias-vazio"]')?.textContent).toContain(
      messages.relicsEmpty,
    );
  });

  it("mostra chefe ativo, golpeia e bloqueia a escavação", () => {
    const onHitBoss = vi.fn();
    render({
      onHitBoss,
      state: { ...STATE, chefeHp: 75, chefeMaxHp: 125, reliquias: ["reliquia_5"] },
    });
    expect(host.querySelector('[data-testid="mina-chefe"]')?.textContent).toContain(
      messages.bossTitle(5),
    );
    expect(host.querySelector('[data-testid="mina-chefe"]')?.textContent).toContain(
      messages.bossHp(75, 125),
    );
    const bossBar = host.querySelector('[data-testid="mina-chefe"] [role="progressbar"]');
    expect(bossBar?.getAttribute("aria-valuenow")).toBe("75");
    expect(bossBar?.getAttribute("aria-valuemax")).toBe("125");
    expect(button("mina-escavar").disabled).toBe(true);
    expect(button("mina-escavar").textContent).toContain(messages.digBossBlocked);
    act(() => button("mina-golpear").click());
    expect(onHitBoss).toHaveBeenCalledWith(1);
    expect(host.querySelector('[data-testid="mina-reliquias"]')?.textContent).toContain(
      messages.relicLabel(5),
    );
  });

  it("desabilita ações pendentes e mostra rótulos de progresso", () => {
    render({ pendingAction: "melhorar:aprendiz" });
    expect(button("mina-melhorar-aprendiz").disabled).toBe(true);
    expect(button("mina-melhorar-aprendiz").textContent).toContain(messages.improving);
    expect(button("mina-escavar").disabled).toBe(true);

    render({ pendingAction: "escavar" });
    expect(button("mina-escavar").textContent).toContain(messages.digging);

    render({ pendingAction: "resgatar:profundidade_5" });
    expect(button("mina-resgatar-profundidade_5").textContent).toContain(messages.claiming);

    render({
      pendingAction: "golpear",
      state: { ...STATE, chefeHp: 75, chefeMaxHp: 125 },
    });
    expect(button("mina-golpear").textContent).toContain(messages.bossHitting);
  });

  it("mostra loading, erro com retry, erro de ação, offline, links e som", () => {
    const onRetryLoad = vi.fn();
    render({ loading: true, state: null, onRetryLoad });
    expect(host.textContent).toContain(messages.loading);

    render({ loading: false, loadError: true, state: null, onRetryLoad });
    expect(host.textContent).toContain(messages.loadError);
    const retry = Array.from(host.querySelectorAll("button")).find((b) =>
      b.textContent?.includes(messages.retry),
    );
    act(() => retry?.click());
    expect(onRetryLoad).toHaveBeenCalledTimes(1);

    const onToggleSound = vi.fn();
    render({
      actionError: "Sem minério",
      soundEnabled: false,
      onToggleSound,
      backHref: "/experiencias",
      walletHref: "/carteira",
      walletLabel: "12 faíscas",
      state: { ...STATE, producaoLimitadaOffline: true },
    });
    expect(host.querySelector('[data-testid="mina-action-error"]')?.textContent).toContain(
      "Sem minério",
    );
    expect(host.textContent).toContain(messages.offlineCapActive);
    expect(host.querySelector('a[href="/experiencias"]')).not.toBeNull();
    expect(host.querySelector('[data-testid="mina-wallet"]')?.getAttribute("href")).toBe(
      "/carteira",
    );
    expect(host.textContent).toContain("12 faíscas");
    const soundButton = host.querySelector<HTMLButtonElement>(
      `button[aria-label="${messages.soundOff}"]`,
    );
    act(() => soundButton?.click());
    expect(onToggleSound).toHaveBeenCalledTimes(1);
  });

  it("mostra a cena 2D com minerador, rocha, ganho e chefe", () => {
    render();
    const cena = host.querySelector('[data-testid="mina-cena"]');
    expect(cena?.getAttribute("aria-label")).toBe(messages.sceneLabel(STATE.profundidade, false));
    expect(cena?.querySelector('[data-testid="mina-minerar"]')).not.toBeNull();
    act(() => button("mina-minerar").click());
    expect(cena?.querySelector('[data-testid="mina-ganho"]')?.textContent).toContain("+2");
    expect(cena?.querySelector(".cena-mina__mineiro")?.getAttribute("data-golpe")).toBe("sim");
    render({ state: { ...STATE, chefeHp: 75, chefeMaxHp: 125 } });
    expect(host.querySelector('[data-testid="mina-cena"]')?.getAttribute("aria-label")).toBe(
      messages.sceneLabel(STATE.profundidade, true),
    );
    expect(
      host.querySelector('[data-testid="mina-cena"] [data-testid="mina-chefe"]'),
    ).not.toBeNull();
  });
});
