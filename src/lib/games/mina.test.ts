import { describe, expect, it } from "vitest";

import type { MinaState } from "../../types/domain/games/mina-state.js";

import {
  MINA_MAX_OFFLINE_MS,
  chefeMaxHpMina,
  cliquesParaQuebrarChefe,
  cristaisChefeMina,
  custoMelhoriaMina,
  custoProfundidadeMina,
  ehChefeMina,
  percentualMina,
  poderPorCliqueMina,
  previewMina,
  proximaProfundidadeMina,
  reliquiaIdMina,
  vidaChefePercentual,
} from "./mina.js";

function state(overrides: Partial<MinaState> = {}): MinaState {
  return {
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
    melhorias: [],
    reliquias: [],
    marcos: [],
    ...overrides,
  };
}

describe("motor da Mina Infinita", () => {
  it("reproduz custos e curvas do servidor", () => {
    expect(custoMelhoriaMina("picareta", 1)).toBe(15);
    expect(custoMelhoriaMina("picareta", 2)).toBe(23);
    expect(custoMelhoriaMina("picareta", 3)).toBe(36);
    expect(custoMelhoriaMina("aprendiz", 0)).toBe(30);
    expect(custoMelhoriaMina("aprendiz", 1)).toBe(47);
    expect(custoMelhoriaMina("duende", 0)).toBe(300);
    expect(custoMelhoriaMina("duende", 1)).toBe(495);
    expect(custoMelhoriaMina("forja", 0)).toBe(1);
    expect(custoMelhoriaMina("forja", 9)).toBe(10);
    expect(custoProfundidadeMina(1)).toBe(20);
    expect(custoProfundidadeMina(2)).toBe(26);
    expect(custoProfundidadeMina(3)).toBe(35);
    expect(custoProfundidadeMina(4)).toBe(46);
    expect(custoProfundidadeMina(5)).toBe(61);
  });

  it("calcula chefes, cristais, relíquias e percentual", () => {
    expect(ehChefeMina(0)).toBe(false);
    expect(ehChefeMina(4)).toBe(false);
    expect(ehChefeMina(5)).toBe(true);
    expect(ehChefeMina(10)).toBe(true);
    expect(chefeMaxHpMina(5)).toBe(125);
    expect(chefeMaxHpMina(50)).toBe(1250);
    expect(cristaisChefeMina(5)).toBe(1);
    expect(cristaisChefeMina(10)).toBe(2);
    expect(cristaisChefeMina(50)).toBe(6);
    expect(reliquiaIdMina(5)).toBe("reliquia_5");
    expect(percentualMina(0, 0)).toBe(100);
    expect(percentualMina(1, 1)).toBe(130);
    expect(percentualMina(10, 10)).toBe(400);
    expect(poderPorCliqueMina(1, 100)).toBe(1);
    expect(poderPorCliqueMina(5, 105)).toBe(5);
    expect(poderPorCliqueMina(5, 130)).toBe(6);
    expect(poderPorCliqueMina(0, 100)).toBe(1);
  });

  it("projeta a produção offline com teto de 8 h", () => {
    expect(previewMina(state(), 0)).toEqual({ minerio: 100, ganhoMinerio: 0 });
    expect(previewMina(state(), -5_000).ganhoMinerio).toBe(0);
    // 10 min a 180/h = 30
    expect(previewMina(state(), 10 * 60_000)).toEqual({ minerio: 130, ganhoMinerio: 30 });
    // 20 h acumulam só o teto de 8 h: 180 * 8 = 1440
    expect(previewMina(state(), 20 * 3_600_000)).toEqual({ minerio: 1540, ganhoMinerio: 1440 });
    expect(previewMina(state(), MINA_MAX_OFFLINE_MS).ganhoMinerio).toBe(1440);
    expect(previewMina(state({ minerioPorHora: 0 }), 20 * 3_600_000).ganhoMinerio).toBe(0);
  });

  it("calcula progresso e cliques do chefe e a próxima profundidade", () => {
    expect(vidaChefePercentual(state())).toBe(0);
    expect(vidaChefePercentual(state({ chefeHp: 75, chefeMaxHp: 125 }))).toBe(60);
    expect(vidaChefePercentual(state({ chefeHp: 500, chefeMaxHp: 125 }))).toBe(100);
    expect(cliquesParaQuebrarChefe(state())).toBe(0);
    expect(cliquesParaQuebrarChefe(state({ chefeHp: 125, poderPorClique: 5 }))).toBe(25);
    expect(cliquesParaQuebrarChefe(state({ chefeHp: 75, poderPorClique: 5 }))).toBe(15);
    expect(proximaProfundidadeMina(state({ profundidade: 4 }))).toEqual({
      profundidade: 5,
      custo: 61,
    });
    expect(proximaProfundidadeMina(state({ profundidade: 50 })).profundidade).toBe(50);
  });
});
