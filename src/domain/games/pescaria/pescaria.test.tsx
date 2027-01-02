// @vitest-environment jsdom
import { act } from "react";

import { type Root, createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { defaultMessages } from "../../../messages/default-messages.js";
import type { PescariaLance } from "../../../types/domain/games/pescaria-lance.js";
import type { PescariaProps } from "../../../types/domain/games/pescaria-props.js";
import type { PescariaState } from "../../../types/domain/games/pescaria-state.js";

import { PescariaBolso } from "./pescaria.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const copy = defaultMessages.pescaria;

const LANCE_FISGA: PescariaLance = {
  id: 4,
  modo: "normal",
  localId: "lago_tranquilo",
  fase: "fisga",
  peixe: { id: "traira_pintada", raridade: "comum", tamanhoCm: 38, forca: 2 },
  atrasoMs: 900,
  janelaMs: 420,
  duracaoMs: null,
  zonaInicio: null,
  zonaFim: null,
  zonaPerfeitaInicio: null,
  zonaPerfeitaFim: null,
};

const LANCE_RECOLHER: PescariaLance = {
  id: 5,
  modo: "desafio",
  localId: "lago_tranquilo",
  fase: "recolher",
  peixe: { id: "pirarucu_dourado", raridade: "lendaria", tamanhoCm: 132, forca: 4 },
  atrasoMs: null,
  janelaMs: null,
  duracaoMs: 1_700,
  zonaInicio: 320,
  zonaFim: 520,
  zonaPerfeitaInicio: 390,
  zonaPerfeitaFim: 450,
};

function estadoPescaria(overrides: Partial<PescariaState> = {}): PescariaState {
  return {
    game: "pescaria",
    version: 3,
    servidorEm: 1_700_000_000_000,
    situacao: "ocioso",
    lance: null,
    ultimoResultado: {
      desfecho: "capturado",
      peixeId: "traira_pintada",
      raridade: "comum",
      tamanhoCm: 42,
      qualidade: "perfeito",
      valorMf: 214,
      conchas: 10,
      xp: 17,
      recorde: true,
      novoNoLivro: true,
      desafio: false,
    },
    locais: [
      {
        id: "lago_tranquilo",
        nivelRequerido: 1,
        desbloqueado: true,
        especies: ["lambari_prateado", "traira_pintada", "tilapia_do_lago", "pirarucu_dourado"],
      },
      {
        id: "rio_serpentino",
        nivelRequerido: 3,
        desbloqueado: true,
        especies: ["pacu_do_rio", "pintado", "dourado_do_rio", "surubim_lendario"],
      },
      {
        id: "mare_profundo",
        nivelRequerido: 5,
        desbloqueado: false,
        especies: ["robalo_prateado", "badejo", "garoupa_azul", "peixe_espada"],
      },
    ],
    equipamentos: [
      {
        id: "vara_bambu",
        categoria: "vara",
        tier: 1,
        custoConchas: 0,
        owned: true,
        percentual: 100,
        vazioPermille: 0,
      },
      {
        id: "vara_fibra",
        categoria: "vara",
        tier: 2,
        custoConchas: 120,
        owned: false,
        percentual: 125,
        vazioPermille: 0,
      },
      {
        id: "vara_mestre",
        categoria: "vara",
        tier: 3,
        custoConchas: 360,
        owned: false,
        percentual: 150,
        vazioPermille: 0,
      },
      {
        id: "linha_comum",
        categoria: "linha",
        tier: 1,
        custoConchas: 0,
        owned: true,
        percentual: 100,
        vazioPermille: 0,
      },
      {
        id: "linha_resistente",
        categoria: "linha",
        tier: 2,
        custoConchas: 90,
        owned: true,
        percentual: 120,
        vazioPermille: 0,
      },
      {
        id: "linha_fluor",
        categoria: "linha",
        tier: 3,
        custoConchas: 280,
        owned: false,
        percentual: 140,
        vazioPermille: 0,
      },
      {
        id: "isca_massa",
        categoria: "isca",
        tier: 1,
        custoConchas: 0,
        owned: true,
        percentual: 100,
        vazioPermille: 120,
      },
      {
        id: "isca_camarao",
        categoria: "isca",
        tier: 2,
        custoConchas: 100,
        owned: false,
        percentual: 160,
        vazioPermille: 80,
      },
      {
        id: "isca_lendaria",
        categoria: "isca",
        tier: 3,
        custoConchas: 320,
        owned: false,
        percentual: 240,
        vazioPermille: 40,
      },
    ],
    jogador: {
      nivel: 3,
      xp: 210,
      xpNivelAtual: 135,
      xpProximoNivel: 270,
      conchas: 130,
      totalCapturas: 5,
      especiesDescobertas: 3,
      especiesTotal: 12,
    },
    saco: [
      {
        id: 11,
        peixeId: "traira_pintada",
        raridade: "comum",
        tamanhoCm: 42,
        qualidade: "perfeito",
        valorMf: 214,
        conchas: 10,
        xp: 17,
        capturadoEm: 1_700_000_000_000,
        desafio: false,
      },
      {
        id: 12,
        peixeId: "pirarucu_dourado",
        raridade: "lendaria",
        tamanhoCm: 132,
        qualidade: "bom",
        valorMf: 1_716,
        conchas: 50,
        xp: 65,
        capturadoEm: 1_700_000_005_000,
        desafio: true,
      },
    ],
    sacoCapacidade: 20,
    livro: [
      { peixeId: "lambari_prateado", capturado: true, quantidade: 2, maiorCm: 12, primeiraEm: 1 },
      { peixeId: "traira_pintada", capturado: true, quantidade: 2, maiorCm: 42, primeiraEm: 2 },
      { peixeId: "tilapia_do_lago", capturado: true, quantidade: 1, maiorCm: 30, primeiraEm: 3 },
      {
        peixeId: "pirarucu_dourado",
        capturado: false,
        quantidade: 0,
        maiorCm: 0,
        primeiraEm: null,
      },
      { peixeId: "pacu_do_rio", capturado: false, quantidade: 0, maiorCm: 0, primeiraEm: null },
      { peixeId: "pintado", capturado: false, quantidade: 0, maiorCm: 0, primeiraEm: null },
      { peixeId: "dourado_do_rio", capturado: false, quantidade: 0, maiorCm: 0, primeiraEm: null },
      {
        peixeId: "surubim_lendario",
        capturado: false,
        quantidade: 0,
        maiorCm: 0,
        primeiraEm: null,
      },
      { peixeId: "robalo_prateado", capturado: false, quantidade: 0, maiorCm: 0, primeiraEm: null },
      { peixeId: "badejo", capturado: false, quantidade: 0, maiorCm: 0, primeiraEm: null },
      { peixeId: "garoupa_azul", capturado: false, quantidade: 0, maiorCm: 0, primeiraEm: null },
      { peixeId: "peixe_espada", capturado: false, quantidade: 0, maiorCm: 0, primeiraEm: null },
    ],
    desafio: {
      dia: "2027-01-10",
      localId: "lago_tranquilo",
      alvoId: "pirarucu_dourado",
      tentativasMax: 3,
      entradaMf: 1000,
      premioMf: 2000,
      entradaPaga: false,
      venceu: false,
      resgatado: false,
      ativo: false,
      tentativasRestantes: 0,
    },
    conquistas: [
      {
        id: "conquista_primeira_pescaria",
        recompensaMf: 1000,
        alcancada: true,
        resgatada: false,
      },
      { id: "conquista_5_especies", recompensaMf: 1000, alcancada: false, resgatada: false },
      { id: "conquista_10_especies", recompensaMf: 1000, alcancada: false, resgatada: false },
      { id: "conquista_lendario", recompensaMf: 2000, alcancada: false, resgatada: false },
      {
        id: "conquista_livro_completo",
        recompensaMf: 1000,
        alcancada: false,
        resgatada: false,
      },
    ],
    ...overrides,
  };
}

let host: HTMLDivElement;
let root: Root;

function baseProps(overrides: Partial<PescariaProps> = {}): PescariaProps {
  return {
    loading: false,
    loadError: false,
    onRetryLoad: vi.fn(),
    state: estadoPescaria(),
    onArremessar: vi.fn(),
    onFisgar: vi.fn(),
    onRecolher: vi.fn(),
    onAbandonar: vi.fn(),
    onIniciarDesafio: vi.fn(),
    onResgatarDesafio: vi.fn(),
    onComprarEquipamento: vi.fn(),
    onVenderCaptura: vi.fn(),
    onResgatarConquista: vi.fn(),
    ...overrides,
  };
}

function render(props: Partial<PescariaProps> = {}) {
  act(() => root.render(<PescariaBolso {...baseProps(props)} />));
}

function byTestId<T extends Element = HTMLElement>(id: string): T {
  const found = host.querySelector<T>(`[data-testid="${id}"]`);
  if (!found) throw new Error(`elemento ${id} não encontrado`);
  return found;
}

function clickButton(testId: string) {
  act(() => byTestId<HTMLButtonElement>(testId).click());
}

function botaoPorTexto(texto: string): HTMLButtonElement | undefined {
  return Array.from(host.querySelectorAll("button")).find((botao) =>
    botao.textContent?.includes(texto),
  );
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

describe("Pescaria de Bolso — view", () => {
  it("mostra loading, erro com retry, cabeçalho, carteira, som e erro de ação", () => {
    render({ loading: true, state: null });
    expect(host.textContent).toContain(copy.loading);

    const onRetryLoad = vi.fn();
    render({ loadError: true, state: null, onRetryLoad });
    expect(host.textContent).toContain(copy.loadError);
    const retry = botaoPorTexto(copy.retry);
    act(() => retry?.click());
    expect(onRetryLoad).toHaveBeenCalledTimes(1);

    const onToggleSound = vi.fn();
    render({
      actionError: "Falha ao agir",
      soundEnabled: false,
      onToggleSound,
      backHref: "/experiencias",
      walletHref: "/carteira",
      walletLabel: "12 faíscas",
    });
    expect(byTestId("pescaria-action-error").textContent).toContain("Falha ao agir");
    expect(byTestId("pescaria-wallet-label").textContent).toBe("12 faíscas");
    expect(host.querySelector('a[href="/experiencias"]')).not.toBeNull();
    expect(host.querySelector('a[href="/carteira"]')).not.toBeNull();
    const srcs = Array.from(host.querySelectorAll("img")).map(
      (img) => img.getAttribute("src") ?? "",
    );
    expect(srcs.length).toBeGreaterThan(0);
    expect(srcs.some((src) => src.includes("tc-") || src.includes("kenney-toon"))).toBe(false);
    expect(byTestId("pescaria-som").getAttribute("aria-label")).toBe(copy.soundOff);
    act(() => byTestId<HTMLButtonElement>("pescaria-som").click());
    expect(onToggleSound).toHaveBeenCalledTimes(1);
  });

  it("resume jogador, resultado, saco, livro, loja e ranking", () => {
    const props = baseProps({
      ranking: {
        entries: [
          {
            rank: 1,
            username: "ana",
            name: "Ana",
            pontuacao: 640,
            especies: 5,
            capturas: 9,
            nivel: 4,
          },
        ],
      },
    });
    render(props);

    expect(byTestId("pescaria-conchas").textContent).toBe("130");
    expect(byTestId("pescaria-jogador").textContent).toContain(copy.levelLabel(3));
    expect(byTestId("pescaria-jogador").textContent).toContain(copy.bookProgressValue(3, 12));

    const resultado = byTestId("pescaria-resultado");
    expect(resultado.getAttribute("data-desfecho")).toBe("capturado");
    expect(resultado.textContent).toContain(copy.resultCaptured("Traíra pintada", 42));
    expect(resultado.textContent).toContain(copy.resultQuality.perfeito);
    expect(resultado.textContent).toContain(copy.resultRecord);
    expect(resultado.textContent).toContain(copy.resultNewSpecies);

    expect(byTestId("pescaria-captura-11").textContent).toContain("Traíra pintada");
    expect(byTestId("pescaria-captura-12").textContent).toContain("Pirarucu dourado");
    expect(byTestId("pescaria-captura-12").textContent).toContain(copy.sackChallengeBadge);
    expect(byTestId("pescaria-livro-lambari_prateado").getAttribute("data-capturado")).toBe("sim");
    expect(byTestId("pescaria-livro-pirarucu_dourado").getAttribute("data-capturado")).toBe("nao");
    expect(byTestId("pescaria-livro").querySelectorAll("li")).toHaveLength(12);
    expect(byTestId("pescaria-livro-pontos").textContent).toContain("138");
    expect(byTestId("pescaria-loja-conchas").textContent).toBe("130");
    expect(byTestId("pescaria-ranking-lista").textContent).toContain("Ana");
    expect(byTestId("pescaria-ranking-lista").textContent).toContain("@ana");
  });

  it("mostra estados vazios de saco, ranking e loading do ranking", () => {
    render({ state: estadoPescaria({ saco: [] }), ranking: null });
    expect(byTestId("pescaria-saco-vazio").textContent).toBe(copy.sackEmpty);
    expect(byTestId("pescaria-ranking-vazio").textContent).toBe(copy.rankingEmpty);

    render({ state: estadoPescaria({ saco: [] }), ranking: null, rankingLoading: true });
    expect(byTestId("pescaria-ranking-carregando").textContent).toBe(copy.rankingLoading);
  });

  it("arremessa com local e equipamentos escolhidos", () => {
    const onArremessar = vi.fn();
    render({ onArremessar });

    expect(byTestId<HTMLButtonElement>("pescaria-local-mare_profundo").disabled).toBe(true);
    clickButton("pescaria-local-rio_serpentino");
    expect(byTestId("pescaria-local-rio_serpentino").getAttribute("aria-pressed")).toBe("true");
    clickButton("pescaria-equip-linha_resistente");
    expect(byTestId("pescaria-equip-linha_resistente").getAttribute("aria-pressed")).toBe("true");

    clickButton("pescaria-arremessar");
    expect(onArremessar).toHaveBeenCalledWith(
      "rio_serpentino",
      "vara_bambu",
      "linha_resistente",
      "isca_massa",
    );
  });

  it("bloqueia arremesso com saco cheio e mostra o aviso", () => {
    const saco = Array.from({ length: 20 }, (_, indice) => ({
      id: indice + 1,
      peixeId: "lambari_prateado" as const,
      raridade: "comum" as const,
      tamanhoCm: 10,
      qualidade: "bom" as const,
      valorMf: 120,
      conchas: 4,
      xp: 8,
      capturadoEm: 1_700_000_000_000,
      desafio: false,
    }));
    render({ state: estadoPescaria({ saco, ultimoResultado: null }) });
    expect(byTestId<HTMLButtonElement>("pescaria-arremessar").disabled).toBe(true);
    expect(byTestId("pescaria-arremessar-dica").textContent).toBe(copy.sackFull);
  });

  it("fase de fisga: espera, botão envia reação, teclado funciona e não duplica", () => {
    const onFisgar = vi.fn();
    render({
      state: estadoPescaria({
        situacao: "fisga",
        lance: LANCE_FISGA,
        ultimoResultado: null,
      }),
      onFisgar,
    });

    expect(byTestId("pescaria-fisga-status").textContent).toBe(copy.fisgaWait);
    expect(host.textContent).toContain(copy.fisgaTitle);
    expect(host.textContent).toContain(copy.fisgaWindow(420));

    clickButton("pescaria-fisgar");
    expect(onFisgar).toHaveBeenCalledTimes(1);
    expect(onFisgar).toHaveBeenCalledWith(4, 0);
    expect(byTestId<HTMLButtonElement>("pescaria-fisgar").disabled).toBe(true);
    clickButton("pescaria-fisgar");
    expect(onFisgar).toHaveBeenCalledTimes(1);
  });

  it("fase de fisga aceita Espaço pelo teclado e confirma abandono", () => {
    const onFisgar = vi.fn();
    const onAbandonar = vi.fn();
    render({
      state: estadoPescaria({
        situacao: "fisga",
        lance: LANCE_FISGA,
        ultimoResultado: null,
      }),
      onFisgar,
      onAbandonar,
    });

    act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: " " }));
    });
    expect(onFisgar).toHaveBeenCalledWith(4, 0);

    clickButton("pescaria-abandonar");
    expect(host.textContent).toContain(copy.abandonConfirm);
    clickButton("pescaria-abandonar-cancelar");
    expect(onAbandonar).not.toHaveBeenCalled();
    clickButton("pescaria-abandonar");
    clickButton("pescaria-abandonar-confirmar");
    expect(onAbandonar).toHaveBeenCalledTimes(1);
  });

  it("fase de recolhida: barra com zonas, puxar envia posição e deixar passar envia null", () => {
    const onRecolher = vi.fn();
    render({
      state: estadoPescaria({
        situacao: "recolher",
        lance: LANCE_RECOLHER,
        ultimoResultado: null,
      }),
      onRecolher,
    });

    expect(host.textContent).toContain(copy.recolherFish(copy.peixes.pirarucu_dourado, 132));
    expect(byTestId("pescaria-barra").getAttribute("aria-label")).toBe(copy.recolherHint);
    expect(byTestId("pescaria-fase-recolher").textContent).toContain(copy.recolherPerfect);
    clickButton("pescaria-puxar");
    expect(onRecolher).toHaveBeenCalledWith(5, 0);
    expect(byTestId<HTMLButtonElement>("pescaria-puxar").disabled).toBe(true);
  });

  it("fase de recolhida: deixar passar envia posição nula", () => {
    const onRecolher = vi.fn();
    render({
      state: estadoPescaria({
        situacao: "recolher",
        lance: LANCE_RECOLHER,
        ultimoResultado: null,
      }),
      onRecolher,
    });
    clickButton("pescaria-deixar-passar");
    expect(onRecolher).toHaveBeenCalledWith(5, null);
  });

  it("zera o cronômetro ao trocar de fase para não auto-encerrar a recolhida", async () => {
    const onFisgar = vi.fn();
    const onRecolher = vi.fn();
    render({
      state: estadoPescaria({
        situacao: "fisga",
        lance: { ...LANCE_FISGA, id: 8, atrasoMs: 10, janelaMs: 20 },
        ultimoResultado: null,
      }),
      onFisgar,
      onRecolher,
    });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 170));
    });
    expect(onFisgar).toHaveBeenCalledTimes(1);
    render({
      state: estadoPescaria({
        situacao: "recolher",
        lance: { ...LANCE_RECOLHER, id: 8, duracaoMs: 100, zonaInicio: 10, zonaFim: 90 },
        ultimoResultado: null,
      }),
      onFisgar,
      onRecolher,
    });
    expect(onRecolher).not.toHaveBeenCalled();
  });

  it("reabilita a ação da fase quando a requisição falha e a fase continua a mesma", () => {
    const onFisgar = vi.fn();
    const estadoFisga = estadoPescaria({
      situacao: "fisga",
      lance: LANCE_FISGA,
      ultimoResultado: null,
    });
    render({ state: estadoFisga, onFisgar, pendingAction: "fisgar" });
    expect(byTestId<HTMLButtonElement>("pescaria-fisgar").disabled).toBe(true);
    render({ state: estadoFisga, onFisgar, pendingAction: null });
    expect(byTestId<HTMLButtonElement>("pescaria-fisgar").disabled).toBe(false);
    clickButton("pescaria-fisgar");
    expect(onFisgar).toHaveBeenCalledWith(4, 0);
  });

  it("vende captura, compra equipamento e resgata conquista", () => {
    const onVenderCaptura = vi.fn();
    const onComprarEquipamento = vi.fn();
    const onResgatarConquista = vi.fn();
    render({ onVenderCaptura, onComprarEquipamento, onResgatarConquista });

    clickButton("pescaria-vender-11");
    expect(onVenderCaptura).toHaveBeenCalledWith(11);

    expect(byTestId<HTMLButtonElement>("pescaria-comprar-vara_fibra").disabled).toBe(false);
    expect(byTestId<HTMLButtonElement>("pescaria-comprar-vara_mestre").disabled).toBe(true);
    clickButton("pescaria-comprar-vara_fibra");
    expect(onComprarEquipamento).toHaveBeenCalledWith("vara_fibra");
    expect(byTestId("pescaria-item-linha_resistente").textContent).toContain(copy.shopOwned);
    expect(byTestId("pescaria-item-vara_mestre").textContent).toContain(copy.shopNoConchas);

    clickButton("pescaria-resgatar-conquista_primeira_pescaria");
    expect(onResgatarConquista).toHaveBeenCalledWith("conquista_primeira_pescaria");
    expect(byTestId("pescaria-conquista-conquista_5_especies").textContent).toContain(
      copy.achievementLocked,
    );
  });

  it("desafio: treino grátis, entrada paga com confirmação, retry, prêmio e resgatado", () => {
    const onIniciarDesafio = vi.fn();
    const onResgatarDesafio = vi.fn();
    render({ onIniciarDesafio, onResgatarDesafio });

    expect(host.textContent).toContain(
      copy.challengeTarget(copy.peixes.pirarucu_dourado, copy.locals.lago_tranquilo.name),
    );
    clickButton("pescaria-desafio-iniciar");
    expect(onIniciarDesafio).toHaveBeenLastCalledWith(0, false);

    clickButton("pescaria-desafio-modo-pago");
    expect(byTestId<HTMLButtonElement>("pescaria-desafio-iniciar").disabled).toBe(true);
    const confirmar = byTestId<HTMLInputElement>("pescaria-desafio-confirmar");
    act(() => confirmar.click());
    expect(confirmar.checked).toBe(true);
    clickButton("pescaria-desafio-iniciar");
    expect(onIniciarDesafio).toHaveBeenLastCalledWith(1, true);

    const vencido = estadoPescaria({
      desafio: {
        ...estadoPescaria().desafio,
        entradaPaga: true,
        venceu: true,
        tentativasRestantes: 0,
      },
    });
    render({ state: vencido, onResgatarDesafio });
    expect(byTestId("pescaria-desafio-resgatar-bloco").textContent).toContain(
      copy.challengeWon(copy.faiscas(2000)),
    );
    clickButton("pescaria-desafio-resgatar");
    expect(onResgatarDesafio).toHaveBeenCalledTimes(1);

    const resgatado = estadoPescaria({
      desafio: { ...vencido.desafio, resgatado: true },
    });
    render({ state: resgatado });
    expect(byTestId("pescaria-desafio-resgatado").textContent).toContain(copy.challengeClaimed);

    const perdido = estadoPescaria({
      desafio: {
        ...estadoPescaria().desafio,
        entradaPaga: true,
        venceu: false,
        resgatado: false,
      },
    });
    const onIniciar2 = vi.fn();
    render({ state: perdido, onIniciarDesafio: onIniciar2 });
    expect(byTestId("pescaria-desafio-perdido").textContent).toContain(copy.challengeLost);
    clickButton("pescaria-desafio-retry");
    expect(onIniciar2).toHaveBeenCalledWith(0, false);

    const ativo = estadoPescaria({
      situacao: "desafio",
      ultimoResultado: null,
      desafio: { ...estadoPescaria().desafio, ativo: true, tentativasRestantes: 2 },
    });
    render({ state: ativo });
    expect(byTestId("pescaria-desafio-ativo").textContent).toContain(copy.challengeActive);
    expect(byTestId("pescaria-desafio-badge").textContent).toContain(copy.challengeActiveBadge);
  });

  it("mostra falhas do último resultado com textos específicos", () => {
    const base = estadoPescaria().ultimoResultado!;
    render({
      state: estadoPescaria({
        ultimoResultado: { ...base, desfecho: "cedo", qualidade: null, valorMf: null },
      }),
    });
    expect(byTestId("pescaria-resultado").textContent).toContain(
      copy.resultCedo(copy.peixes.traira_pintada),
    );

    render({
      state: estadoPescaria({
        ultimoResultado: { ...base, desfecho: "tarde" },
      }),
    });
    expect(byTestId("pescaria-resultado").textContent).toContain(
      copy.resultTarde(copy.peixes.traira_pintada),
    );

    render({
      state: estadoPescaria({
        ultimoResultado: { ...base, desfecho: "fora_da_zona" },
      }),
    });
    expect(byTestId("pescaria-resultado").textContent).toContain(
      copy.resultFora(copy.peixes.traira_pintada),
    );

    render({
      state: estadoPescaria({
        ultimoResultado: { ...base, desfecho: "vazio", peixeId: null },
      }),
    });
    expect(byTestId("pescaria-resultado").textContent).toContain(copy.resultVazio);

    render({
      state: estadoPescaria({
        ultimoResultado: { ...base, desfecho: "abandonado" },
      }),
    });
    expect(byTestId("pescaria-resultado").textContent).toContain(copy.resultAbandoned);
  });
});
