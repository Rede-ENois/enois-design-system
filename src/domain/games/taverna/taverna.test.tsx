// @vitest-environment jsdom
import { act } from "react";

import { type Root, createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { defaultMessages } from "../../../messages/default-messages.js";
import type { TavernaProps } from "../../../types/domain/games/taverna-props.js";
import type { TavernaState } from "../../../types/domain/games/taverna-state.js";

import { TavernaIdle } from "./taverna.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const messages = defaultMessages.taverna;

const STATE: TavernaState = {
  game: "taverna",
  version: 3,
  servidorEm: 1_700_000_000_000,
  ultimaSincronizacao: 1_700_000_000_000,
  moedas: 500,
  moedasPorHora: 236,
  reputacao: 12,
  reputacaoPorHora: 12,
  producaoLimitadaOffline: false,
  melhorias: [
    { id: "mesas", nivel: 2, nivelMax: 25, proximoCusto: 24, producaoPorHora: 120 },
    { id: "cozinha", nivel: 1, nivelMax: 20, proximoCusto: 68, producaoPorHora: 45 },
    { id: "adega", nivel: 20, nivelMax: 20, proximoCusto: null, producaoPorHora: 600 },
  ],
  funcionarios: [
    {
      id: "criado",
      contratado: false,
      custo: 120,
      requisitoMelhoria: null,
      requisitoNivel: null,
      bonusProducaoPercentual: 15,
      bonusReputacaoPorHora: 0,
    },
    {
      id: "cozinheira",
      contratado: false,
      custo: 260,
      requisitoMelhoria: "cozinha",
      requisitoNivel: 2,
      bonusProducaoPercentual: 25,
      bonusReputacaoPorHora: 0,
    },
    {
      id: "bardo",
      contratado: false,
      custo: 600,
      requisitoMelhoria: "mesas",
      requisitoNivel: 3,
      bonusProducaoPercentual: 10,
      bonusReputacaoPorHora: 2,
    },
  ],
  receitas: [
    { id: "sopa_raizes", desbloqueada: true, requisitoCozinha: 1, bonusProducaoPercentual: 5 },
    {
      id: "ensopado_viajante",
      desbloqueada: false,
      requisitoCozinha: 3,
      bonusProducaoPercentual: 5,
    },
    { id: "assado_casa", desbloqueada: false, requisitoCozinha: 5, bonusProducaoPercentual: 5 },
  ],
  dia: "2027-01-02",
  objetivos: [
    {
      id: "melhorias",
      progresso: 1,
      alvo: 2,
      recompensaMf: 2000,
      concluido: false,
      resgatado: false,
    },
    {
      id: "moedas",
      progresso: 300,
      alvo: 300,
      recompensaMf: 2000,
      concluido: true,
      resgatado: false,
    },
    {
      id: "reputacao",
      progresso: 4,
      alvo: 4,
      recompensaMf: 1000,
      concluido: true,
      resgatado: true,
    },
  ],
};

let host: HTMLDivElement;
let root: Root;

function baseProps(overrides: Partial<TavernaProps> = {}): TavernaProps {
  return {
    loading: false,
    loadError: false,
    onRetryLoad: vi.fn(),
    state: STATE,
    onImprove: vi.fn(),
    onHire: vi.fn(),
    onClaim: vi.fn(),
    ...overrides,
  };
}

function render(props: TavernaProps) {
  act(() => root.render(<TavernaIdle {...props} />));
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

describe("Taverna Idle — view", () => {
  it("mostra recursos, melhorias, receitas e objetivos do snapshot", () => {
    render(baseProps());
    const text = host.textContent ?? "";
    expect(text).toContain(messages.title);
    expect(text).toContain(messages.coinsLabel);
    expect(text).toContain("+236/h");
    expect(text).toContain("120 moedas/h");
    expect(text).toContain(messages.improvementCost(24));
    expect(button("taverna-melhorar-adega").disabled).toBe(true);
    expect(button("taverna-melhorar-adega").textContent).toContain(messages.improvementMax);
    expect(
      host.querySelector('[data-testid="taverna-receita-sopa_raizes"]')?.textContent,
    ).toContain(messages.recipeUnlocked);
    expect(
      host.querySelector('[data-testid="taverna-receita-ensopado_viajante"]')?.textContent,
    ).toContain(messages.recipeLocked(3));
    const bar = host.querySelector('[data-testid="taverna-objetivo-moedas"] [role="progressbar"]');
    expect(bar?.getAttribute("aria-valuenow")).toBe("300");
    expect(bar?.getAttribute("aria-valuemax")).toBe("300");
  });

  it("dispara melhoria, contratação e resgate e desabilita durante a pendência", () => {
    const onImprove = vi.fn();
    const onHire = vi.fn();
    const onClaim = vi.fn();
    render(baseProps({ onImprove, onHire, onClaim }));

    act(() => button("taverna-melhorar-mesas").click());
    expect(onImprove).toHaveBeenCalledWith("mesas");

    act(() => button("taverna-contratar-criado").click());
    expect(onHire).toHaveBeenCalledWith("criado");

    expect(button("taverna-contratar-cozinheira").disabled).toBe(true);
    expect(button("taverna-contratar-cozinheira").textContent).toContain(messages.locked);
    expect(host.querySelector('[data-testid="taverna-funcionario-bardo"]')?.textContent).toContain(
      messages.requires(messages.improvements.mesas.name, 3),
    );

    act(() => button("taverna-resgatar-moedas").click());
    expect(onClaim).toHaveBeenCalledWith("moedas");
    expect(button("taverna-resgatar-melhorias").disabled).toBe(true);
    expect(button("taverna-resgatar-reputacao").disabled).toBe(true);
    expect(button("taverna-resgatar-reputacao").textContent).toContain(messages.claimed);

    render(baseProps({ pendingAction: "melhorar:mesas" }));
    expect(button("taverna-melhorar-mesas").disabled).toBe(true);
    expect(button("taverna-melhorar-mesas").textContent).toContain(messages.improving);
    expect(button("taverna-contratar-criado").disabled).toBe(true);

    render(baseProps({ pendingAction: "contratar:criado" }));
    expect(button("taverna-contratar-criado").textContent).toContain(messages.hiring);

    render(baseProps({ pendingAction: "resgatar:moedas" }));
    expect(button("taverna-resgatar-moedas").textContent).toContain(messages.claiming);
  });

  it("respeita moedas insuficientes e funcionário já contratado", () => {
    render(baseProps({ state: { ...STATE, moedas: 10 } }));
    expect(button("taverna-melhorar-mesas").disabled).toBe(true);
    expect(button("taverna-contratar-criado").disabled).toBe(true);

    render(
      baseProps({
        state: {
          ...STATE,
          funcionarios: STATE.funcionarios.map((f) =>
            f.id === "criado" ? { ...f, contratado: true } : f,
          ),
        },
      }),
    );
    expect(button("taverna-contratar-criado").disabled).toBe(true);
    expect(button("taverna-contratar-criado").textContent).toContain(messages.hired);
  });

  it("mostra carregamento, erro com retry, erro de ação, aviso offline e links", () => {
    const onRetryLoad = vi.fn();
    render(baseProps({ loading: true, state: null, onRetryLoad }));
    expect(host.textContent).toContain(messages.loading);

    render(baseProps({ loading: false, loadError: true, state: null, onRetryLoad }));
    expect(host.textContent).toContain(messages.loadError);
    const retry = Array.from(host.querySelectorAll("button")).find((b) =>
      b.textContent?.includes(messages.retry),
    );
    act(() => retry?.click());
    expect(onRetryLoad).toHaveBeenCalledTimes(1);

    const onToggleSound = vi.fn();
    render(
      baseProps({
        actionError: "Sem moedas",
        soundEnabled: false,
        onToggleSound,
        backHref: "/experiencias",
        walletHref: "/carteira",
        walletLabel: "12 faíscas",
        state: { ...STATE, producaoLimitadaOffline: true },
      }),
    );
    expect(host.querySelector('[data-testid="taverna-action-error"]')?.textContent).toContain(
      "Sem moedas",
    );
    expect(host.textContent).toContain(messages.offlineCapActive);
    expect(host.querySelector('a[href="/experiencias"]')).not.toBeNull();
    expect(host.querySelector('[data-testid="taverna-wallet"]')?.getAttribute("href")).toBe(
      "/carteira",
    );
    expect(host.textContent).toContain("12 faíscas");
    const soundButton = host.querySelector<HTMLButtonElement>(
      `button[aria-label="${messages.soundOff}"]`,
    );
    act(() => soundButton?.click());
    expect(onToggleSound).toHaveBeenCalledTimes(1);
  });

  it("mostra a cena 2D com mesas, barris e equipe conforme o snapshot", () => {
    render(baseProps());
    const cena = host.querySelector('[data-testid="taverna-cena"]');
    expect(cena?.getAttribute("aria-label")).toBe(messages.sceneLabel);
    expect(host.querySelectorAll('[data-testid^="taverna-cena-mesa-"]').length).toBe(1);
    expect(host.querySelectorAll('[data-testid^="taverna-cena-barril-"]').length).toBe(4);
    expect(host.querySelector('[data-testid="taverna-cena-bardo"]')).toBeNull();
    const contratados = STATE.funcionarios.map((funcionario) => ({
      ...funcionario,
      contratado: true,
    }));
    const melhoradas = STATE.melhorias.map((melhoria) =>
      melhoria.id === "mesas" ? { ...melhoria, nivel: 12 } : melhoria,
    );
    render(baseProps({ state: { ...STATE, funcionarios: contratados, melhorias: melhoradas } }));
    expect(host.querySelector('[data-testid="taverna-cena-bardo"]')).not.toBeNull();
    expect(host.querySelector('[data-testid="taverna-cena-cozinheira"]')).not.toBeNull();
    expect(host.querySelector('[data-testid="taverna-cena-criado"]')).not.toBeNull();
    expect(host.querySelectorAll('[data-testid^="taverna-cena-mesa-"]').length).toBe(3);
    const cenaCheia = host.querySelector('[data-testid="taverna-cena"]');
    const srcs = Array.from(cenaCheia?.querySelectorAll("img") ?? []).map(
      (img) => img.getAttribute("src") ?? "",
    );
    for (const arquivo of [
      "mod-keeper.webp",
      "mod-cook.webp",
      "mod-bard.webp",
      "mod-waiter.webp",
      "mod-patron-1.webp",
      "mod-patron-2.webp",
      "mod-patron-3.webp",
    ]) {
      expect(srcs.filter((src) => src.includes(arquivo))).toHaveLength(1);
    }
    expect(srcs.some((src) => src.includes("tc-"))).toBe(false);
  });
});
