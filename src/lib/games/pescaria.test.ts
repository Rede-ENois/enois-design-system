import { describe, expect, it } from "vitest";

import type { PescariaEquipamento } from "../../types/domain/games/pescaria-equipamento.js";
import type { PescariaLance } from "../../types/domain/games/pescaria-lance.js";
import type { PescariaState } from "../../types/domain/games/pescaria-state.js";

import {
  PESCARIA_CATEGORIAS,
  PESCARIA_CONQUISTAS_IDS,
  PESCARIA_LOCAIS,
  PESCARIA_PEIXES,
  duracaoRecolhidaMs,
  equipamentoPorId,
  janelaFisgaMs,
  larguraZonaPermille,
  localCatalogo,
  melhorEquipamento,
  nivelParaXp,
  peixeCatalogo,
  peixesDoLocal,
  percentualXp,
  podeIniciarDesafioPescaria,
  podeResgatarConquista,
  podeResgatarDesafioPescaria,
  pontuacaoColecao,
  posicaoRecolhida,
  reacaoFisgaMs,
  statusCompraEquipamento,
  xpParaNivel,
  xpProximoNivel,
  zonaDaParada,
} from "./pescaria.js";

function estado(overrides: Partial<PescariaState> = {}): PescariaState {
  return {
    game: "pescaria",
    version: 1,
    servidorEm: 1_700_000_000_000,
    situacao: "ocioso",
    lance: null,
    ultimoResultado: null,
    locais: [
      {
        id: "lago_tranquilo",
        nivelRequerido: 1,
        desbloqueado: true,
        especies: [...localCatalogo("lago_tranquilo").especies],
      },
      {
        id: "rio_serpentino",
        nivelRequerido: 3,
        desbloqueado: false,
        especies: [...localCatalogo("rio_serpentino").especies],
      },
      {
        id: "mare_profundo",
        nivelRequerido: 5,
        desbloqueado: false,
        especies: [...localCatalogo("mare_profundo").especies],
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
        owned: false,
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
      nivel: 1,
      xp: 0,
      xpNivelAtual: 0,
      xpProximoNivel: 45,
      conchas: 30,
      totalCapturas: 0,
      especiesDescobertas: 0,
      especiesTotal: 12,
    },
    saco: [],
    sacoCapacidade: 20,
    livro: PESCARIA_PEIXES.map((peixe) => ({
      peixeId: peixe.id,
      capturado: false,
      quantidade: 0,
      maiorCm: 0,
      primeiraEm: null,
    })),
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
        alcancada: false,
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

const LANCE_BASE: PescariaLance = {
  id: 7,
  modo: "normal",
  localId: "lago_tranquilo",
  fase: "recolher",
  peixe: { id: "traira_pintada", raridade: "comum", tamanhoCm: 40, forca: 2 },
  atrasoMs: null,
  janelaMs: null,
  duracaoMs: 1_400,
  zonaInicio: 200,
  zonaFim: 500,
  zonaPerfeitaInicio: 320,
  zonaPerfeitaFim: 380,
};

describe("motor da Pescaria de Bolso", () => {
  it("expõe catálogo de locais, espécies, categorias e conquistas", () => {
    expect(PESCARIA_LOCAIS.map((local) => local.id)).toEqual([
      "lago_tranquilo",
      "rio_serpentino",
      "mare_profundo",
    ]);
    expect(PESCARIA_PEIXES).toHaveLength(12);
    expect(PESCARIA_CONQUISTAS_IDS).toEqual([
      "conquista_primeira_pescaria",
      "conquista_5_especies",
      "conquista_10_especies",
      "conquista_lendario",
      "conquista_livro_completo",
    ]);
    expect(PESCARIA_CATEGORIAS).toEqual(["vara", "linha", "isca"]);
    expect(peixesDoLocal("lago_tranquilo").map((peixe) => peixe.id)).toEqual([
      "lambari_prateado",
      "traira_pintada",
      "tilapia_do_lago",
      "pirarucu_dourado",
    ]);
    expect(peixesDoLocal("mare_profundo").map((peixe) => peixe.id)).toContain("peixe_espada");
    expect(peixeCatalogo("surubim_lendario").raridade).toBe("lendaria");
    expect(peixeCatalogo("dourado_do_rio").valorBaseMf).toBe(750);
    expect(localCatalogo("rio_serpentino").nivelRequerido).toBe(3);
  });

  it("espelha a curva de XP e o progresso do nível", () => {
    expect(xpParaNivel(1)).toBe(0);
    expect(xpParaNivel(2)).toBe(45);
    expect(xpParaNivel(3)).toBe(135);
    expect(xpParaNivel(4)).toBe(270);
    expect(xpParaNivel(5)).toBe(450);
    expect(xpParaNivel(20)).toBe(8_550);
    expect(xpParaNivel(99)).toBe(8_550);
    expect(nivelParaXp(0)).toBe(1);
    expect(nivelParaXp(44)).toBe(1);
    expect(nivelParaXp(45)).toBe(2);
    expect(nivelParaXp(134)).toBe(2);
    expect(nivelParaXp(135)).toBe(3);
    expect(nivelParaXp(8_550)).toBe(20);
    expect(xpProximoNivel(0)).toBe(45);
    expect(xpProximoNivel(8_550)).toBeNull();
    expect(
      percentualXp({
        nivel: 2,
        xp: 90,
        xpNivelAtual: 45,
        xpProximoNivel: 135,
        conchas: 0,
        totalCapturas: 0,
        especiesDescobertas: 0,
        especiesTotal: 12,
      }),
    ).toBe(50);
    expect(
      percentualXp({
        nivel: 20,
        xp: 8_550,
        xpNivelAtual: 8_550,
        xpProximoNivel: null,
        conchas: 0,
        totalCapturas: 0,
        especiesDescobertas: 12,
        especiesTotal: 12,
      }),
    ).toBe(100);
  });

  it("calcula janela de fisga, duração e largura da zona como o servidor", () => {
    expect(janelaFisgaMs(1, 100)).toBe(840);
    expect(janelaFisgaMs(4, 100)).toBe(510);
    expect(janelaFisgaMs(4, 140)).toBe(714);
    expect(janelaFisgaMs(50, 100)).toBe(260);
    expect(janelaFisgaMs(4, 0)).toBe(260);
    expect(duracaoRecolhidaMs(1)).toBe(1_250);
    expect(duracaoRecolhidaMs(4)).toBe(1_700);
    expect(larguraZonaPermille(1, 100)).toBe(300);
    expect(larguraZonaPermille(4, 100)).toBe(180);
    expect(larguraZonaPermille(4, 150)).toBe(270);
    expect(larguraZonaPermille(1, 150)).toBe(450);
    expect(larguraZonaPermille(30, 100)).toBe(80);
    expect(larguraZonaPermille(1, 500)).toBe(700);
  });

  it("calcula posição do marcador e zona da parada com bordas inclusivas", () => {
    expect(posicaoRecolhida(0, 1_400)).toBe(0);
    expect(posicaoRecolhida(700, 1_400)).toBe(500);
    expect(posicaoRecolhida(1_400, 1_400)).toBe(1000);
    expect(posicaoRecolhida(9_999, 1_400)).toBe(1000);
    expect(posicaoRecolhida(-50, 1_400)).toBe(0);
    expect(posicaoRecolhida(500, 0)).toBe(0);
    expect(zonaDaParada(LANCE_BASE, 199)).toBe("fora");
    expect(zonaDaParada(LANCE_BASE, 200)).toBe("boa");
    expect(zonaDaParada(LANCE_BASE, 319)).toBe("boa");
    expect(zonaDaParada(LANCE_BASE, 320)).toBe("perfeita");
    expect(zonaDaParada(LANCE_BASE, 380)).toBe("perfeita");
    expect(zonaDaParada(LANCE_BASE, 381)).toBe("boa");
    expect(zonaDaParada(LANCE_BASE, 500)).toBe("boa");
    expect(zonaDaParada(LANCE_BASE, 501)).toBe("fora");
    expect(zonaDaParada({ ...LANCE_BASE, zonaInicio: null, zonaFim: null }, 300)).toBe("fora");
  });

  it("mede reação desde a mordida sem valores negativos", () => {
    expect(reacaoFisgaMs(900, 900)).toBe(0);
    expect(reacaoFisgaMs(700, 900)).toBe(0);
    expect(reacaoFisgaMs(1_150, 900)).toBe(250);
    expect(reacaoFisgaMs(50, 900)).toBe(0);
  });

  it("soma a pontuação de coleção somente das espécies capturadas", () => {
    expect(pontuacaoColecao([])).toBe(0);
    const livro = estado().livro.map((item) => {
      if (item.peixeId === "lambari_prateado") {
        return { ...item, capturado: true, quantidade: 3, maiorCm: 14 };
      }
      if (item.peixeId === "pirarucu_dourado") {
        return { ...item, capturado: true, quantidade: 1, maiorCm: 120 };
      }
      return item;
    });
    expect(pontuacaoColecao(livro)).toBe(10 + 14 + 120 + 120);
  });

  it("valida compra, desafio, conquistas e melhor equipamento", () => {
    const base = estado();
    const varaFibra = equipamentoPorId(base, "vara_fibra") as PescariaEquipamento;
    expect(statusCompraEquipamento(varaFibra, 30)).toBe("sem_conchas");
    expect(statusCompraEquipamento(varaFibra, 120)).toBe("ok");
    expect(statusCompraEquipamento({ ...varaFibra, owned: true }, 0)).toBe("owned");

    expect(podeIniciarDesafioPescaria(base, false, false)).toBe(true);
    expect(podeIniciarDesafioPescaria(base, true, false)).toBe(false);
    expect(podeIniciarDesafioPescaria(base, true, true)).toBe(true);

    const pago = estado({
      desafio: { ...base.desafio, entradaPaga: true },
    });
    expect(podeIniciarDesafioPescaria(pago, true, false)).toBe(true);

    const comLance = estado({ lance: { ...LANCE_BASE, fase: "fisga" } });
    expect(podeIniciarDesafioPescaria(comLance, false, false)).toBe(false);
    const ativo = estado({ desafio: { ...base.desafio, ativo: true } });
    expect(podeIniciarDesafioPescaria(ativo, false, false)).toBe(false);
    const venceu = estado({ desafio: { ...base.desafio, venceu: true } });
    expect(podeIniciarDesafioPescaria(venceu, false, false)).toBe(false);
    const resgatado = estado({ desafio: { ...base.desafio, resgatado: true } });
    expect(podeIniciarDesafioPescaria(resgatado, false, false)).toBe(false);
    const sacoCheio = estado({
      saco: Array.from({ length: 20 }, (_, indice) => ({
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
      })),
    });
    expect(podeIniciarDesafioPescaria(sacoCheio, false, false)).toBe(false);

    expect(podeResgatarDesafioPescaria(base.desafio)).toBe(false);
    expect(podeResgatarDesafioPescaria({ ...base.desafio, entradaPaga: true, venceu: true })).toBe(
      true,
    );
    expect(
      podeResgatarDesafioPescaria({
        ...base.desafio,
        entradaPaga: true,
        venceu: true,
        resgatado: true,
      }),
    ).toBe(false);
    expect(podeResgatarDesafioPescaria({ ...base.desafio, venceu: true })).toBe(false);

    expect(podeResgatarConquista(base.conquistas[0]!)).toBe(false);
    expect(podeResgatarConquista({ ...base.conquistas[0]!, alcancada: true })).toBe(true);
    expect(
      podeResgatarConquista({ ...base.conquistas[0]!, alcancada: true, resgatada: true }),
    ).toBe(false);

    expect(melhorEquipamento(base, "vara").id).toBe("vara_bambu");
    const comFibra = estado({
      equipamentos: base.equipamentos.map((item) =>
        item.id === "vara_fibra" ? { ...item, owned: true } : item,
      ),
    });
    expect(melhorEquipamento(comFibra, "vara").id).toBe("vara_fibra");
    expect(equipamentoPorId(comFibra, "vara_mestre")).not.toBeNull();
  });
});
