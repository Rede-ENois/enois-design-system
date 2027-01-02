import { describe, expect, it } from "vitest";

import type { FortalezaMapa } from "../../types/domain/games/fortaleza-mapa.js";
import type { FortalezaPartida } from "../../types/domain/games/fortaleza-partida.js";
import type { FortalezaTorre } from "../../types/domain/games/fortaleza-torre.js";

import {
  FORTALEZA_CONQUISTAS_IDS,
  FORTALEZA_DIFICULDADES,
  FORTALEZA_MAPAS_IDS,
  FORTALEZA_TORRES,
  celulaNoCaminho,
  celulasNoAlcance,
  contarEventos,
  mapaState,
  ordemEspecializacoes,
  percentualOnda,
  percentualVida,
  podeIniciarDesafio,
  podeResgatarDesafio,
  statusConstrucao,
  torreCatalogo,
  torreNaCelula,
} from "./fortaleza.js";

const MAPA: FortalezaMapa = {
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
  ],
};

const TORRE: FortalezaTorre = {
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

function partida(overrides: Partial<FortalezaPartida> = {}): FortalezaPartida {
  return {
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
    torres: [],
    entradaPaga: false,
    ...overrides,
  };
}

const DESAFIO = {
  dia: "2027-01-10",
  mapa: "serpentina" as const,
  dificuldade: "normal" as const,
  ondas: 8,
  entradaMf: 1000,
  premioMf: 2000,
  entradaPaga: false,
  venceu: false,
  resgatado: false,
};

describe("motor da Última Fortaleza", () => {
  it("expõe catálogo de mapas, dificuldades, torres e conquistas", () => {
    expect(FORTALEZA_MAPAS_IDS).toEqual(["vau_do_rio", "serpentina", "ultima_muralha"]);
    expect(FORTALEZA_DIFICULDADES).toEqual(["facil", "normal", "dificil"]);
    expect(FORTALEZA_TORRES.map((torre) => torre.id)).toEqual([
      "arqueira",
      "morteiro",
      "gelo",
      "estandarte",
    ]);
    expect(torreCatalogo("arqueira").custo).toBe(50);
    expect(torreCatalogo("morteiro").especializacoes.map((espec) => espec.id)).toEqual([
      "morteiro_metralha",
      "morteiro_pesado",
    ]);
    expect(torreCatalogo("gelo").tipoDano).toBe("magico");
    expect(torreCatalogo("estandarte").custo).toBe(70);
    expect(FORTALEZA_CONQUISTAS_IDS).toHaveLength(5);
  });

  it("valida construção por célula, ouro, limite e caminho", () => {
    expect(celulaNoCaminho(MAPA, 1, 1)).toBe(true);
    expect(celulaNoCaminho(MAPA, 1, 2)).toBe(false);
    expect(statusConstrucao(partida(), MAPA, "arqueira", -1, 0)).toBe("fora");
    expect(statusConstrucao(partida(), MAPA, "arqueira", 0, 9)).toBe("fora");
    expect(statusConstrucao(partida(), MAPA, "arqueira", 0, 1)).toBe("caminho");
    expect(statusConstrucao(partida({ torres: [TORRE] }), MAPA, "arqueira", 1, 2)).toBe("ocupada");
    expect(statusConstrucao(partida({ ouro: 49 }), MAPA, "arqueira", 1, 2)).toBe("sem_ouro");
    expect(statusConstrucao(partida({ ouro: 50 }), MAPA, "arqueira", 1, 2)).toBe("ok");
    const cheia = Array.from({ length: 40 }, (_, index) => ({
      ...TORRE,
      id: index + 1,
      x: index % 9,
      y: 8,
    }));
    expect(statusConstrucao(partida({ ouro: 500, torres: cheia }), MAPA, "arqueira", 1, 2)).toBe(
      "limite",
    );
    expect(torreNaCelula(partida({ torres: [TORRE] }), 1, 2)?.id).toBe(1);
    expect(torreNaCelula(partida({ torres: [TORRE] }), 2, 2)).toBeNull();
  });

  it("calcula alcance, percentuais e especializações", () => {
    expect(percentualVida(10, 20)).toBe(50);
    expect(percentualVida(0, 20)).toBe(0);
    expect(percentualVida(30, 20)).toBe(100);
    expect(percentualVida(1, 0)).toBe(0);
    expect(percentualOnda(3, 12)).toBe(25);
    expect(percentualOnda(12, 12)).toBe(100);
    expect(percentualOnda(0, 12)).toBe(0);
    const alcance = celulasNoAlcance(4, 4, 26);
    expect(alcance).toContainEqual({ x: 4, y: 2 });
    expect(alcance).toContainEqual({ x: 6, y: 4 });
    expect(alcance).not.toContainEqual({ x: 4, y: 4 });
    expect(alcance.every((celula) => celula.x >= 0 && celula.x < 9)).toBe(true);
    expect(
      ordemEspecializacoes({
        ...TORRE,
        especializacoesDisponiveis: ["arqueira_rajada"],
      }).map((espec) => espec.id),
    ).toEqual(["arqueira_rajada"]);
    expect(ordemEspecializacoes(TORRE)).toEqual([]);
  });

  it("decide entrada/prêmio do desafio e conta eventos do relatório", () => {
    expect(podeIniciarDesafio(DESAFIO, false, false)).toBe(true);
    expect(podeIniciarDesafio(DESAFIO, true, false)).toBe(false);
    expect(podeIniciarDesafio(DESAFIO, true, true)).toBe(true);
    expect(podeIniciarDesafio({ ...DESAFIO, entradaPaga: true }, true, false)).toBe(true);
    expect(podeResgatarDesafio(DESAFIO)).toBe(false);
    expect(podeResgatarDesafio({ ...DESAFIO, entradaPaga: true, venceu: true })).toBe(true);
    expect(
      podeResgatarDesafio({ ...DESAFIO, entradaPaga: true, venceu: true, resgatado: true }),
    ).toBe(false);
    expect(
      contarEventos([
        { tick: 1, tipo: "abate", ref: "batedor", valor: 10 },
        { tick: 2, tipo: "abate", ref: "soldado", valor: 15 },
        { tick: 3, tipo: "cura", ref: "curandeiro", valor: 10 },
        { tick: 4, tipo: "vazamento", ref: "batedor", valor: 1 },
        { tick: 5, tipo: "invocacao", ref: "batedor", valor: 2 },
      ]),
    ).toEqual({ abate: 2, vazamento: 1, cura: 1, invocacao: 1 });
  });

  it("busca mapa pelo estado", () => {
    const state = {
      game: "fortaleza" as const,
      version: 1,
      servidorEm: 0,
      situacao: "ocioso" as const,
      partida: null,
      ultimoResultado: null,
      mapas: [MAPA],
      desafio: DESAFIO,
      conquistas: [],
      melhorOnda: 0,
    };
    expect(mapaState(state, "vau_do_rio")?.ondas).toBe(12);
    expect(mapaState(state, "serpentina")).toBeNull();
  });
});
