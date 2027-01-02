import { describe, expect, it } from "vitest";

import type { CronicasState } from "../../types/domain/games/cronicas-state.js";

import {
  CRONICAS_APOSTA_MAXIMA,
  CRONICAS_APOSTA_MINIMA,
  CRONICAS_CLASSES,
  apostaMaximaCronicas,
  classeCronicas,
  comportamentoCronicas,
  consumiveisCronicas,
  pagamentoApostaCronicas,
  percentualCronicas,
  podeIniciarExpedicaoCronicas,
  statusApostaCronicas,
  tipoItemCronicas,
  tomIntencaoCronicas,
  xpNecessarioCronicas,
} from "./cronicas.js";

const STATE: CronicasState = {
  game: "cronicas",
  version: 1,
  servidorEm: 1_700_000_000_000,
  classe: "guerreiro",
  iniciado: true,
  nivel: 1,
  nivelMax: 20,
  xp: 0,
  xpProximo: 40,
  pontosAtributo: 0,
  atributos: { forca: 6, agilidade: 3, intelecto: 2, vitalidade: 6 },
  hp: 38,
  hpMax: 38,
  mp: 9,
  mpMax: 9,
  ataque: 10,
  defesa: 3,
  criticoPercent: 11,
  esquivaPercent: 3,
  ouro: 80,
  equipamento: { arma: "arma_graveto", armadura: null, acessorio: null },
  inventario: [
    { id: "pocao_pequena", qtd: 2 },
    { id: "espada_curta", qtd: 1 },
    { id: "pele_curtida", qtd: 3 },
  ],
  habilidades: [{ id: "golpe_firme", custoMp: 3 }],
  zonas: [
    {
      id: "clareira",
      desbloqueada: true,
      chefeDerrotado: false,
      requisitoChefeId: null,
      chefeId: "guardiao_clareira",
    },
    {
      id: "bosque",
      desbloqueada: false,
      chefeDerrotado: false,
      requisitoChefeId: "guardiao_clareira",
      chefeId: "loba_alfa",
    },
  ],
  expedicao: null,
  veneno: null,
  missoes: [],
  conquistas: [],
  receitas: [],
  loja: [],
  diaria: {
    dia: "2027-01-10",
    abates: 0,
    alvo: 3,
    concluida: false,
    resgatada: false,
    recompensaMf: 1000,
  },
  log: [],
};

describe("motor das Crônicas de Énóis", () => {
  it("expõe classes com atributos e habilidades do servidor", () => {
    expect(CRONICAS_CLASSES.map((classe) => classe.id)).toEqual([
      "guerreiro",
      "arcanista",
      "ladino",
    ]);
    expect(classeCronicas("guerreiro").atributos).toEqual({
      forca: 6,
      agilidade: 3,
      intelecto: 2,
      vitalidade: 6,
    });
    expect(classeCronicas("arcanista").habilidadeId).toBe("faisca_arcana");
    expect(classeCronicas("ladino").custoMp).toBe(3);
  });

  it("reproduz a curva de XP e percentuais com limites", () => {
    expect(xpNecessarioCronicas(1)).toBe(40);
    expect(xpNecessarioCronicas(2)).toBe(75);
    expect(xpNecessarioCronicas(5)).toBe(180);
    expect(xpNecessarioCronicas(20)).toBe(705);
    expect(percentualCronicas(0, 38)).toBe(0);
    expect(percentualCronicas(19, 38)).toBe(50);
    expect(percentualCronicas(50, 38)).toBe(100);
    expect(percentualCronicas(10, 0)).toBe(0);
    expect(percentualCronicas(Number.NaN, 10)).toBe(0);
  });

  it("valida aposta de ouro com mínimo, máximo, saldo e confirmação", () => {
    expect(statusApostaCronicas(80, 0, false)).toBe("sem_aposta");
    expect(statusApostaCronicas(80, -5, true)).toBe("sem_aposta");
    expect(statusApostaCronicas(80, 5, true)).toBe("abaixo_minimo");
    expect(statusApostaCronicas(80, 150, true)).toBe("acima_maximo");
    expect(statusApostaCronicas(120, 100, true)).toBe("ok");
    expect(statusApostaCronicas(15, 20, true)).toBe("sem_ouro");
    expect(statusApostaCronicas(80, 20, false)).toBe("confirmacao");
    expect(statusApostaCronicas(80, 20, true)).toBe("ok");
    expect(apostaMaximaCronicas(80)).toBe(80);
    expect(apostaMaximaCronicas(250)).toBe(CRONICAS_APOSTA_MAXIMA);
    expect(apostaMaximaCronicas(5)).toBe(5);
    expect(apostaMaximaCronicas(Number.NaN)).toBe(0);
    expect(pagamentoApostaCronicas(20)).toBe(40);
    expect(pagamentoApostaCronicas(-10)).toBe(0);
    expect(CRONICAS_APOSTA_MINIMA).toBe(10);
  });

  it("traduz intenção, comportamento, tipo de item e consumíveis", () => {
    expect(tomIntencaoCronicas("golpe_pesado")).toBe("perigo");
    expect(tomIntencaoCronicas("carregando")).toBe("aviso");
    expect(tomIntencaoCronicas("curando")).toBe("cura");
    expect(tomIntencaoCronicas("veneno")).toBe("veneno");
    expect(tomIntencaoCronicas("ataque")).toBe("neutro");
    expect(comportamentoCronicas("investida")).toBe("investida");
    expect(comportamentoCronicas("desconhecido")).toBe("basico");
    expect(tipoItemCronicas("pocao_media")).toBe("consumivel");
    expect(tipoItemCronicas("espada_curta")).toBe("arma");
    expect(tipoItemCronicas("pele_curtida")).toBe("material");
    expect(tipoItemCronicas("item_futuro")).toBe("material");
    expect(consumiveisCronicas(STATE)).toEqual([{ id: "pocao_pequena", qtd: 2 }]);
    expect(podeIniciarExpedicaoCronicas(STATE, "clareira", 0, false)).toBe(true);
    expect(podeIniciarExpedicaoCronicas(STATE, "clareira", 20, false)).toBe(false);
    expect(podeIniciarExpedicaoCronicas(STATE, "clareira", 20, true)).toBe(true);
    expect(podeIniciarExpedicaoCronicas(STATE, "clareira", 90, true)).toBe(false);
    expect(podeIniciarExpedicaoCronicas(STATE, "bosque", 0, false)).toBe(false);
    expect(podeIniciarExpedicaoCronicas(STATE, "marte", 0, false)).toBe(false);
  });
});
