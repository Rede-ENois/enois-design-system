// @vitest-environment jsdom
import { act } from "react";

import { type Root, createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { defaultMessages } from "../../../messages/default-messages.js";
import type { FortalezaProps } from "../../../types/domain/games/fortaleza-props.js";
import type { FortalezaState } from "../../../types/domain/games/fortaleza-state.js";
import type { FortalezaTorre } from "../../../types/domain/games/fortaleza-torre.js";

import { FortalezaDefense } from "./fortaleza.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const copy = defaultMessages.fortaleza;

const MAPA_BASE: FortalezaState["mapas"][number] = {
  id: "vau_do_rio",
  ondas: 12,
  vidaBase: 20,
  ouroBase: 120,
  colunas: 9,
  linhas: 9,
  caminho: [
    { x: 0, y: 1 },
    { x: 1, y: 1 },
    { x: 2, y: 1 },
    { x: 3, y: 1 },
    { x: 3, y: 2 },
    { x: 3, y: 3 },
    { x: 3, y: 4 },
    { x: 3, y: 5 },
    { x: 2, y: 5 },
    { x: 1, y: 5 },
    { x: 1, y: 6 },
    { x: 1, y: 7 },
    { x: 2, y: 7 },
    { x: 3, y: 7 },
  ],
};

const TORRE_ARQUEIRA: FortalezaTorre = {
  id: 1,
  tipo: "arqueira",
  x: 1,
  y: 2,
  nivel: 1,
  nivelMax: 3,
  especializacao: null,
  custoMelhoria: 45,
  custoEspecializacao: null,
  especializacoesDisponiveis: [],
  dano: 14,
  tipoDano: "fisico",
  cadenciaTicks: 8,
  alcance: 26,
  areaRaio: 0,
  slowPercent: 0,
  bonusDanoPercent: 0,
  bonusCadenciaPercent: 0,
  vendaValor: 30,
};

const TORRE_ARQUEIRA_MAX: FortalezaTorre = {
  ...TORRE_ARQUEIRA,
  nivel: 3,
  custoMelhoria: null,
  custoEspecializacao: 85,
  especializacoesDisponiveis: ["arqueira_precisa", "arqueira_rajada"],
  dano: 25,
  cadenciaTicks: 7,
  alcance: 28,
  vendaValor: 99,
};

const TORRE_ESTANDARTE: FortalezaTorre = {
  id: 2,
  tipo: "estandarte",
  x: 1,
  y: 2,
  nivel: 1,
  nivelMax: 3,
  especializacao: null,
  custoMelhoria: 55,
  custoEspecializacao: null,
  especializacoesDisponiveis: [],
  dano: 0,
  tipoDano: "suporte",
  cadenciaTicks: 0,
  alcance: 25,
  areaRaio: 0,
  slowPercent: 0,
  bonusDanoPercent: 20,
  bonusCadenciaPercent: 0,
  vendaValor: 42,
};

function lobbyState(overrides: Partial<FortalezaState> = {}): FortalezaState {
  return {
    game: "fortaleza",
    version: 3,
    servidorEm: 1_700_000_000_000,
    situacao: "ocioso",
    partida: null,
    ultimoResultado: {
      mapa: "vau_do_rio",
      dificuldade: "normal",
      modo: "campanha",
      pontuacao: 640,
      ondas: 12,
      ondasTotais: 12,
      vida: 14,
      vitoria: true,
      recorde: true,
    },
    mapas: [
      MAPA_BASE,
      {
        ...MAPA_BASE,
        id: "serpentina",
        ondas: 14,
        vidaBase: 18,
        ouroBase: 130,
      },
      {
        ...MAPA_BASE,
        id: "ultima_muralha",
        ondas: 15,
        vidaBase: 16,
        ouroBase: 140,
      },
    ],
    desafio: {
      dia: "2027-01-10",
      mapa: "serpentina",
      dificuldade: "normal",
      ondas: 8,
      entradaMf: 1000,
      premioMf: 2000,
      entradaPaga: false,
      venceu: false,
      resgatado: false,
    },
    conquistas: [
      { id: "conquista_onda_10", recompensaMf: 1000, alcancada: true, resgatada: false },
      { id: "conquista_vitoria_vau", recompensaMf: 2000, alcancada: false, resgatada: false },
      {
        id: "conquista_vitoria_serpentina",
        recompensaMf: 2000,
        alcancada: false,
        resgatada: false,
      },
      {
        id: "conquista_vitoria_muralha",
        recompensaMf: 2000,
        alcancada: false,
        resgatada: false,
      },
      { id: "conquista_lenda", recompensaMf: 1000, alcancada: false, resgatada: false },
    ],
    melhorOnda: 12,
    ...overrides,
  };
}

function battleState(
  torres: FortalezaTorre[] = [],
  overrides: Partial<FortalezaState> = {},
): FortalezaState {
  return lobbyState({
    situacao: "ativa",
    ultimoResultado: null,
    partida: {
      mapa: "vau_do_rio",
      dificuldade: "normal",
      modo: "campanha",
      vida: 20,
      vidaMax: 20,
      ouro: 120,
      onda: 0,
      ondasTotais: 12,
      proximaOnda: 1,
      pontuacao: 0,
      torres,
      entradaPaga: false,
    },
    ...overrides,
  });
}

let host: HTMLDivElement;
let root: Root;

function baseProps(overrides: Partial<FortalezaProps> = {}): FortalezaProps {
  return {
    loading: false,
    loadError: false,
    onRetryLoad: vi.fn(),
    state: lobbyState(),
    onStart: vi.fn(),
    onStartChallenge: vi.fn(),
    onBuild: vi.fn(),
    onUpgrade: vi.fn(),
    onSpecialize: vi.fn(),
    onSell: vi.fn(),
    onStartWave: vi.fn(),
    onAbandon: vi.fn(),
    onClaimAchievement: vi.fn(),
    onClaimChallenge: vi.fn(),
    ...overrides,
  };
}

function render(props: Partial<FortalezaProps> = {}) {
  act(() => root.render(<FortalezaDefense {...baseProps(props)} />));
}

function byTestId<T extends Element = HTMLElement>(id: string): T {
  const found = host.querySelector<T>(`[data-testid="${id}"]`);
  if (!found) throw new Error(`elemento ${id} não encontrado`);
  return found;
}

function clickButton(testId: string) {
  act(() => byTestId<HTMLButtonElement>(testId).click());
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

describe("Última Fortaleza — view", () => {
  it("mostra loading, erro com retry, cabeçalho, carteira, som e erro de ação", () => {
    render({ loading: true, state: null });
    expect(host.textContent).toContain(copy.loading);

    const onRetryLoad = vi.fn();
    render({ loadError: true, state: null, onRetryLoad });
    expect(host.textContent).toContain(copy.loadError);
    const retry = Array.from(host.querySelectorAll("button")).find((botao) =>
      botao.textContent?.includes(copy.retry),
    );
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
    expect(host.querySelector('a[href="/experiencias"]')).not.toBeNull();
    expect(byTestId("fortaleza-wallet").getAttribute("href")).toBe("/carteira");
    expect(byTestId("fortaleza-wallet-label").textContent).toBe("12 faíscas");
    expect(byTestId("fortaleza-action-error").textContent).toContain("Falha ao agir");
    const som = byTestId<HTMLButtonElement>("fortaleza-som");
    expect(som.getAttribute("aria-label")).toBe(copy.soundOff);
    act(() => som.click());
    expect(onToggleSound).toHaveBeenCalledTimes(1);
  });

  it("no lobby escolhe mapa/dificuldade, inicia partida e desafio com confirmação e resgates", () => {
    const onStart = vi.fn();
    const onStartChallenge = vi.fn();
    const onClaimAchievement = vi.fn();
    const onRankingSelect = vi.fn();
    render({
      onStart,
      onStartChallenge,
      onClaimAchievement,
      onRankingSelect,
      ranking: {
        mapa: "vau_do_rio",
        dificuldade: "normal",
        entries: [
          { rank: 1, username: "ana", name: "Ana", pontuacao: 980, ondas: 12, vitoria: true },
          { rank: 2, username: "anon", name: "", pontuacao: 420, ondas: 9, vitoria: false },
        ],
      },
    });

    const resultado = byTestId("fortaleza-ultimo-resultado");
    expect(resultado.textContent).toContain(copy.lastResultVictory);
    expect(resultado.textContent).toContain(copy.lastResultRecord);
    expect(resultado.textContent).toContain(copy.lastResultSummary(copy.scoreValue(640), 12, 12));

    expect(byTestId("fortaleza-mapa-vau_do_rio").getAttribute("aria-pressed")).toBe("true");
    expect(byTestId("fortaleza-mapa-vau_do_rio").textContent).toContain(copy.mapas.vau_do_rio.name);
    clickButton("fortaleza-mapa-serpentina");
    expect(byTestId("fortaleza-mapa-serpentina").getAttribute("aria-pressed")).toBe("true");
    expect(onRankingSelect).toHaveBeenCalledWith("serpentina", "normal");
    clickButton("fortaleza-dificuldade-dificil");
    expect(byTestId("fortaleza-dificuldade-dificil").getAttribute("aria-pressed")).toBe("true");
    expect(onRankingSelect).toHaveBeenCalledWith("serpentina", "dificil");
    expect(byTestId("fortaleza-iniciar-partida").textContent).toContain(
      copy.startButton(copy.mapas.serpentina.name, copy.difficulties.dificil.name),
    );
    clickButton("fortaleza-iniciar-partida");
    expect(onStart).toHaveBeenCalledWith("serpentina", "dificil");

    expect(byTestId("fortaleza-desafio-modo-gratis").getAttribute("aria-pressed")).toBe("true");
    expect(host.textContent).toContain(copy.challengeLocked);
    clickButton("fortaleza-desafio-iniciar");
    expect(onStartChallenge).toHaveBeenLastCalledWith(0);

    clickButton("fortaleza-desafio-modo-pago");
    expect(byTestId<HTMLButtonElement>("fortaleza-desafio-iniciar").disabled).toBe(true);
    act(() => byTestId<HTMLInputElement>("fortaleza-desafio-confirmar").click());
    expect(byTestId<HTMLButtonElement>("fortaleza-desafio-iniciar").disabled).toBe(false);
    clickButton("fortaleza-desafio-iniciar");
    expect(onStartChallenge).toHaveBeenLastCalledWith(1);

    expect(byTestId<HTMLButtonElement>("fortaleza-resgatar-conquista_onda_10").disabled).toBe(
      false,
    );
    clickButton("fortaleza-resgatar-conquista_onda_10");
    expect(onClaimAchievement).toHaveBeenCalledWith("conquista_onda_10");
    expect(byTestId<HTMLButtonElement>("fortaleza-resgatar-conquista_vitoria_vau").disabled).toBe(
      true,
    );
    expect(byTestId("fortaleza-resgatar-conquista_vitoria_vau").textContent).toContain(
      copy.rewardLocked,
    );

    const ranking = byTestId("fortaleza-ranking-lista");
    expect(ranking.textContent).toContain(copy.rankingEntry(1, "Ana", copy.scoreValue(980), 12));
    expect(ranking.textContent).toContain(copy.rankingEntry(2, "anon", copy.scoreValue(420), 9));
    expect(ranking.textContent).toContain(copy.rankingVictory);
  });

  it("no campo monta torre, seleciona, melhora e vende", () => {
    const onBuild = vi.fn();
    const onUpgrade = vi.fn();
    const onSell = vi.fn();
    render({ state: battleState(), onBuild, onUpgrade, onSell });

    expect(byTestId("fortaleza-vida").textContent).toContain(copy.vidaValue(20, 20));
    expect(byTestId("fortaleza-ouro").textContent).toContain(copy.ouroValue(120));
    expect(byTestId("fortaleza-onda").textContent).toContain(copy.waveLabel(1, 12));
    expect(byTestId("fortaleza-pontuacao").textContent).toContain(copy.scoreValue(0));
    expect(host.querySelectorAll('[data-testid^="fortaleza-celula-"]').length).toBe(81);

    const caminho = byTestId<HTMLButtonElement>("fortaleza-celula-0-1");
    expect(caminho.disabled).toBe(true);
    expect(caminho.getAttribute("aria-label")).toContain(copy.cellPath);
    const livre = byTestId<HTMLButtonElement>("fortaleza-celula-1-2");
    expect(livre.disabled).toBe(true);
    expect(livre.getAttribute("aria-label")).toContain(copy.cellFree);

    clickButton("fortaleza-torre-opcao-arqueira");
    expect(byTestId("fortaleza-torre-opcao-arqueira").getAttribute("aria-pressed")).toBe("true");
    expect(byTestId<HTMLButtonElement>("fortaleza-celula-1-2").disabled).toBe(false);
    expect(byTestId<HTMLButtonElement>("fortaleza-celula-0-1").disabled).toBe(true);
    clickButton("fortaleza-celula-1-2");
    expect(onBuild).toHaveBeenCalledWith("arqueira", 1, 2);

    render({ state: battleState([TORRE_ARQUEIRA]), onUpgrade, onSell });
    clickButton("fortaleza-celula-1-2");
    const detalhe = byTestId("fortaleza-torre-detalhe");
    expect(detalhe.textContent).toContain(copy.torres.arqueira.name);
    expect(detalhe.textContent).toContain(copy.towerLevel(1, 3));
    expect(detalhe.textContent).toContain(copy.valueDano(14));
    expect(detalhe.textContent).toContain(copy.valueCadencia(8));
    expect(detalhe.textContent).toContain(copy.valueAlcance(26));
    expect(detalhe.textContent).toContain(copy.valueVenda(30));
    expect(byTestId("fortaleza-torre-detalhe").textContent).toContain(copy.upgradeButton(45));
    clickButton("fortaleza-melhorar-1");
    expect(onUpgrade).toHaveBeenCalledWith(1);
    clickButton("fortaleza-vender-1");
    expect(onSell).toHaveBeenCalledWith(1);
    clickButton("fortaleza-deselecionar");
    expect(host.querySelector('[data-testid="fortaleza-torre-detalhe"]')).toBeNull();
    expect(byTestId("fortaleza-sem-torre").textContent).toBe(copy.selectedEmpty);
  });

  it("especializa no nível máximo, mostra suporte, inicia onda, abandona e exibe relatório", () => {
    const onSpecialize = vi.fn();
    const onStartWave = vi.fn();
    const onAbandon = vi.fn();
    render({
      state: battleState([TORRE_ARQUEIRA_MAX], {
        partida: {
          mapa: "vau_do_rio",
          dificuldade: "normal",
          modo: "campanha",
          vida: 20,
          vidaMax: 20,
          ouro: 200,
          onda: 3,
          ondasTotais: 12,
          proximaOnda: 4,
          pontuacao: 300,
          torres: [TORRE_ARQUEIRA_MAX],
          entradaPaga: false,
        },
      }),
      onSpecialize,
      onStartWave,
      onAbandon,
    });
    clickButton("fortaleza-celula-1-2");
    const melhoria = byTestId<HTMLButtonElement>("fortaleza-melhorar-1");
    expect(melhoria.disabled).toBe(true);
    expect(melhoria.textContent).toContain(copy.upgradeMax);
    expect(byTestId("fortaleza-torre-detalhe").textContent).toContain(copy.specializeTitle);
    clickButton("fortaleza-especializar-1-arqueira_precisa");
    expect(onSpecialize).toHaveBeenCalledWith(1, "arqueira_precisa");
    clickButton("fortaleza-especializar-1-arqueira_rajada");
    expect(onSpecialize).toHaveBeenLastCalledWith(1, "arqueira_rajada");

    clickButton("fortaleza-iniciar-onda");
    expect(onStartWave).toHaveBeenCalledTimes(1);

    clickButton("fortaleza-abandonar");
    expect(byTestId("fortaleza-confirmar-abandono")).not.toBeNull();
    clickButton("fortaleza-cancelar-abandono");
    expect(host.querySelector('[data-testid="fortaleza-confirmar-abandono"]')).toBeNull();
    clickButton("fortaleza-abandonar");
    clickButton("fortaleza-confirmar-abandono");
    expect(onAbandon).toHaveBeenCalledTimes(1);

    render({
      state: battleState([TORRE_ESTANDARTE]),
      report: {
        onda: 3,
        abates: 12,
        vazamentos: 1,
        ouroGanho: 96,
        pontuacaoGanha: 185,
        danoTotal: 1840,
        curas: 20,
        invocacoes: 1,
        vidaRestante: 19,
        ondaConcluida: true,
        vitoria: false,
        derrota: false,
        eventos: [
          { tick: 14, tipo: "abate", ref: "batedor", valor: 10 },
          { tick: 20, tipo: "vazamento", ref: "soldado", valor: 1 },
          { tick: 32, tipo: "cura", ref: "curandeiro", valor: 10 },
          { tick: 44, tipo: "invocacao", ref: "batedor", valor: 2 },
        ],
      },
    });
    const relatorio = byTestId("fortaleza-relatorio");
    expect(relatorio.textContent).toContain(copy.reportTitle(3));
    expect(relatorio.textContent).toContain(copy.reportAbates(12));
    expect(relatorio.textContent).toContain(copy.reportVazamentos(1));
    expect(relatorio.textContent).toContain(copy.reportOuro(96));
    expect(relatorio.textContent).toContain(copy.reportPontuacao(185));
    expect(relatorio.textContent).toContain(copy.reportCuras(20));
    expect(relatorio.textContent).toContain(copy.reportInvocacoes(1));
    expect(relatorio.textContent).toContain(copy.reportDano(1840));
    const eventos = byTestId("fortaleza-relatorio-eventos");
    expect(eventos.textContent).toContain(copy.eventos.abate(copy.enemies.batedor, 10));
    expect(eventos.textContent).toContain(copy.eventos.vazamento(copy.enemies.soldado, 1));
    expect(eventos.textContent).toContain(copy.eventos.cura(copy.enemies.curandeiro, 10));
    expect(eventos.textContent).toContain(copy.eventos.invocacao(copy.enemies.batedor, 2));

    clickButton("fortaleza-celula-1-2");
    const suporte = byTestId("fortaleza-torre-detalhe");
    expect(suporte.textContent).toContain(copy.torres.estandarte.name);
    expect(suporte.textContent).toContain(copy.statBonusDano);
    expect(suporte.textContent).toContain(copy.valueBonusDano(20));
    expect(suporte.textContent).not.toContain(copy.statDano);
  });

  it("cobre estados do desafio, ranking, relatório final e pendências", () => {
    const onClaimChallenge = vi.fn();
    const desafioVencido = lobbyState({
      desafio: {
        dia: "2027-01-10",
        mapa: "serpentina",
        dificuldade: "normal",
        ondas: 8,
        entradaMf: 1000,
        premioMf: 2000,
        entradaPaga: true,
        venceu: true,
        resgatado: false,
      },
    });
    render({
      state: desafioVencido,
      onClaimChallenge,
      ranking: null,
      rankingLoading: true,
    });
    expect(byTestId("fortaleza-desafio-entrada-paga").textContent).toBe(copy.challengeEntryPaid);
    clickButton("fortaleza-desafio-resgatar");
    expect(onClaimChallenge).toHaveBeenCalledTimes(1);
    expect(byTestId("fortaleza-ranking-carregando").textContent).toBe(copy.rankingLoading);
    clickButton("fortaleza-desafio-modo-pago");
    expect(byTestId<HTMLButtonElement>("fortaleza-desafio-iniciar").disabled).toBe(false);

    render({
      state: desafioVencido,
      ranking: null,
      rankingLoading: true,
      pendingAction: "iniciar:vau_do_rio:normal",
    });
    expect(byTestId("fortaleza-iniciar-partida").textContent).toContain(copy.starting);

    render({
      state: lobbyState({
        desafio: {
          dia: "2027-01-10",
          mapa: "serpentina",
          dificuldade: "normal",
          ondas: 8,
          entradaMf: 1000,
          premioMf: 2000,
          entradaPaga: true,
          venceu: false,
          resgatado: false,
        },
      }),
      ranking: { mapa: "vau_do_rio", dificuldade: "normal", entries: [] },
      pendingAction: "desafio",
    });
    expect(byTestId("fortaleza-desafio-pendente").textContent).toBe(copy.challengePendingVictory);
    expect(host.querySelector('[data-testid="fortaleza-desafio-resgatar"]')).toBeNull();
    expect(byTestId("fortaleza-ranking-vazio").textContent).toBe(copy.rankingEmpty);
    expect(byTestId("fortaleza-desafio-iniciar").textContent).toContain(copy.challengeStarting);

    render({
      state: lobbyState({
        desafio: {
          dia: "2027-01-10",
          mapa: "serpentina",
          dificuldade: "normal",
          ondas: 8,
          entradaMf: 1000,
          premioMf: 2000,
          entradaPaga: true,
          venceu: true,
          resgatado: true,
        },
      }),
      ranking: { mapa: "vau_do_rio", dificuldade: "normal", entries: [] },
      pendingAction: "conquista:conquista_onda_10",
    });
    expect(byTestId("fortaleza-desafio-resgatado").textContent).toBe(copy.challengeClaimed);
    expect(byTestId("fortaleza-resgatar-conquista_onda_10").textContent).toContain(copy.claiming);

    render({
      state: battleState(),
      report: {
        onda: 12,
        abates: 18,
        vazamentos: 0,
        ouroGanho: 140,
        pontuacaoGanha: 420,
        danoTotal: 5200,
        curas: 0,
        invocacoes: 1,
        vidaRestante: 14,
        ondaConcluida: true,
        vitoria: true,
        derrota: false,
        eventos: [],
      },
      pendingAction: "onda",
    });
    expect(byTestId("fortaleza-relatorio-vitoria").textContent).toBe(copy.reportVictory);
    expect(byTestId("fortaleza-relatorio-eventos-vazio").textContent).toBe(copy.reportEventsEmpty);
    expect(byTestId("fortaleza-iniciar-onda").textContent).toContain(copy.waveStarting);
    expect(byTestId<HTMLButtonElement>("fortaleza-iniciar-onda").disabled).toBe(true);

    render({
      state: battleState(),
      report: {
        onda: 12,
        abates: 1,
        vazamentos: 6,
        ouroGanho: 5,
        pontuacaoGanha: 10,
        danoTotal: 80,
        curas: 0,
        invocacoes: 0,
        vidaRestante: 0,
        ondaConcluida: false,
        vitoria: false,
        derrota: true,
        eventos: [],
      },
    });
    expect(byTestId("fortaleza-relatorio-derrota").textContent).toBe(copy.reportDefeat);
  });
});
