import { describe, expect, it } from "vitest";

import type { TavernaFuncionario } from "../../types/domain/games/taverna-funcionario.js";
import type { TavernaMelhoria } from "../../types/domain/games/taverna-melhoria.js";
import type { TavernaObjetivo } from "../../types/domain/games/taverna-objetivo.js";
import type { TavernaState } from "../../types/domain/games/taverna-state.js";

import {
  TAVERNA_MAX_OFFLINE_MS,
  custoMelhoria,
  faiscasDeMf,
  percentualObjetivo,
  podeContratar,
  podeMelhorar,
  podeResgatar,
  previewTaverna,
  producaoMelhoria,
  requisitoCumprido,
} from "./taverna.js";

const MELHORIAS: TavernaMelhoria[] = [
  { id: "mesas", nivel: 2, nivelMax: 25, proximoCusto: 24, producaoPorHora: 120 },
  { id: "cozinha", nivel: 1, nivelMax: 20, proximoCusto: 68, producaoPorHora: 45 },
  { id: "adega", nivel: 20, nivelMax: 20, proximoCusto: null, producaoPorHora: 600 },
];

const FUNCIONARIO_BASE: TavernaFuncionario = {
  id: "criado",
  contratado: false,
  custo: 120,
  requisitoMelhoria: null,
  requisitoNivel: null,
  bonusProducaoPercentual: 15,
  bonusReputacaoPorHora: 0,
};

function state(overrides: Partial<TavernaState> = {}): TavernaState {
  return {
    game: "taverna",
    version: 1,
    servidorEm: 1_700_000_000_000,
    ultimaSincronizacao: 1_700_000_000_000,
    moedas: 100,
    moedasPorHora: 60,
    reputacao: 5,
    reputacaoPorHora: 12,
    producaoLimitadaOffline: false,
    melhorias: MELHORIAS,
    funcionarios: [],
    receitas: [],
    dia: "2026-10-18",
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
        progresso: 10,
        alvo: 300,
        recompensaMf: 2000,
        concluido: false,
        resgatado: false,
      },
      {
        id: "reputacao",
        progresso: 2,
        alvo: 4,
        recompensaMf: 1000,
        concluido: false,
        resgatado: false,
      },
    ],
    ...overrides,
  };
}

describe("motor da Taverna Idle", () => {
  it("reproduz as curvas de custo e produção do servidor", () => {
    expect(custoMelhoria("mesas", 1)).toBe(15);
    expect(custoMelhoria("mesas", 2)).toBe(24);
    expect(custoMelhoria("mesas", 3)).toBe(38);
    expect(custoMelhoria("mesas", 4)).toBe(61);
    expect(custoMelhoria("cozinha", 0)).toBe(40);
    expect(custoMelhoria("cozinha", 1)).toBe(68);
    expect(custoMelhoria("cozinha", 2)).toBe(116);
    expect(custoMelhoria("adega", 0)).toBe(60);
    expect(custoMelhoria("adega", 1)).toBe(105);
    expect(custoMelhoria("adega", 2)).toBe(184);
    expect(producaoMelhoria("mesas", 1)).toBe(60);
    expect(producaoMelhoria("mesas", 2)).toBe(120);
    expect(producaoMelhoria("cozinha", 0)).toBe(0);
    expect(producaoMelhoria("adega", 3)).toBe(90);
  });

  it("projeta o tick offline com teto de 8 h e sem andar para trás", () => {
    expect(previewTaverna(state(), 0)).toMatchObject({
      moedas: 100,
      reputacao: 5,
      ganhoMoedas: 0,
      ganhoReputacao: 0,
    });
    expect(previewTaverna(state(), -5_000).moedas).toBe(100);

    // 10 minutos a 60/h = 10 moedas; 12/h = 2 de reputação.
    const dezMin = previewTaverna(state(), 10 * 60_000);
    expect(dezMin.moedas).toBe(110);
    expect(dezMin.reputacao).toBe(7);
    expect(dezMin.ganhoMoedas).toBe(10);
    expect(dezMin.ganhoReputacao).toBe(2);

    // 20 h acumulam só o teto de 8 h: 60*8 = 480 moedas e 12*8 = 96 de reputação.
    const offline = previewTaverna(state(), 20 * 3_600_000);
    expect(offline.moedas).toBe(580);
    expect(offline.reputacao).toBe(101);
    expect(previewTaverna(state(), TAVERNA_MAX_OFFLINE_MS).moedas).toBe(580);
  });

  it("avança os objetivos de moedas e reputação até o alvo e mantém melhorias", () => {
    const preview = previewTaverna(
      state({
        moedasPorHora: 600,
        reputacaoPorHora: 24,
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
            progresso: 290,
            alvo: 300,
            recompensaMf: 2000,
            concluido: false,
            resgatado: false,
          },
          {
            id: "reputacao",
            progresso: 4,
            alvo: 4,
            recompensaMf: 1000,
            concluido: false,
            resgatado: false,
          },
        ],
      }),
      10 * 60_000,
    );
    const [melhorias, moedas, reputacao] = preview.objetivos;
    expect(melhorias).toMatchObject({ progresso: 1, concluido: false });
    expect(moedas).toMatchObject({ progresso: 300, concluido: true });
    expect(reputacao).toMatchObject({ progresso: 4, concluido: true });
  });

  it("só permite melhorar quando há custo, nível abaixo do teto e moedas suficientes", () => {
    const mesas = MELHORIAS[0]!;
    expect(podeMelhorar(mesas, 23)).toBe(false);
    expect(podeMelhorar(mesas, 24)).toBe(true);
    const noMaximo = MELHORIAS[2]!;
    expect(noMaximo.proximoCusto).toBeNull();
    expect(podeMelhorar(noMaximo, 1_000_000)).toBe(false);
  });

  it("valida requisitos e moedas de contratação", () => {
    const cozinheira: TavernaFuncionario = {
      ...FUNCIONARIO_BASE,
      id: "cozinheira",
      custo: 260,
      requisitoMelhoria: "cozinha",
      requisitoNivel: 2,
      bonusProducaoPercentual: 25,
    };
    expect(requisitoCumprido(FUNCIONARIO_BASE, MELHORIAS)).toBe(true);
    expect(podeContratar(FUNCIONARIO_BASE, MELHORIAS, 120)).toBe(true);
    expect(podeContratar(FUNCIONARIO_BASE, MELHORIAS, 119)).toBe(false);
    expect(podeContratar({ ...FUNCIONARIO_BASE, contratado: true }, MELHORIAS, 999)).toBe(false);
    expect(requisitoCumprido(cozinheira, MELHORIAS)).toBe(false);
    expect(podeContratar(cozinheira, MELHORIAS, 999)).toBe(false);
    expect(podeContratar(cozinheira, MELHORIAS, 260)).toBe(false);
    expect(
      podeContratar(
        cozinheira,
        MELHORIAS.map((m) => (m.id === "cozinha" ? { ...m, nivel: 2 } : m)),
        260,
      ),
    ).toBe(true);
  });

  it("resgate e progresso dos objetivos são protegidos por estado", () => {
    const concluido: TavernaObjetivo = {
      id: "moedas",
      progresso: 300,
      alvo: 300,
      recompensaMf: 2000,
      concluido: true,
      resgatado: false,
    };
    expect(podeResgatar(concluido)).toBe(true);
    expect(podeResgatar({ ...concluido, resgatado: true })).toBe(false);
    expect(podeResgatar({ ...concluido, progresso: 10, concluido: false })).toBe(false);
    expect(percentualObjetivo(concluido)).toBe(100);
    expect(percentualObjetivo({ ...concluido, progresso: 30, concluido: false })).toBe(10);
    expect(percentualObjetivo({ ...concluido, alvo: 0, progresso: 0 })).toBe(0);
    expect(percentualObjetivo({ ...concluido, progresso: 500, alvo: 300 })).toBe(100);
    expect(faiscasDeMf(2000)).toBe(2);
    expect(faiscasDeMf(1000)).toBe(1);
    expect(faiscasDeMf(500)).toBe(0.5);
    expect(faiscasDeMf(-100)).toBe(0);
  });
});
