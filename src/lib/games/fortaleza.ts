import type { FortalezaCelula } from "../../types/domain/games/fortaleza-celula.js";
import type { FortalezaConquistaId } from "../../types/domain/games/fortaleza-conquista-id.js";
import type { FortalezaConstrucaoStatus } from "../../types/domain/games/fortaleza-construcao-status.js";
import type { FortalezaDesafio } from "../../types/domain/games/fortaleza-desafio.js";
import type { FortalezaDificuldadeId } from "../../types/domain/games/fortaleza-dificuldade-id.js";
import type { FortalezaEventoTipo } from "../../types/domain/games/fortaleza-evento-tipo.js";
import type { FortalezaEvento } from "../../types/domain/games/fortaleza-evento.js";
import type { FortalezaMapaId } from "../../types/domain/games/fortaleza-mapa-id.js";
import type { FortalezaMapa } from "../../types/domain/games/fortaleza-mapa.js";
import type { FortalezaPartida } from "../../types/domain/games/fortaleza-partida.js";
import type { FortalezaState } from "../../types/domain/games/fortaleza-state.js";
import type { FortalezaTorreCatalogo } from "../../types/domain/games/fortaleza-torre-catalogo.js";
import type { FortalezaTorreId } from "../../types/domain/games/fortaleza-torre-id.js";
import type { FortalezaTorre } from "../../types/domain/games/fortaleza-torre.js";

export const FORTALEZA_COLUNAS = 9;
export const FORTALEZA_LINHAS = 9;
export const FORTALEZA_MAX_TORRES = 40;
export const FORTALEZA_TICK_MS = 100;

const TORRE_ARQUEIRA: FortalezaTorreCatalogo = {
  id: "arqueira",
  custo: 50,
  tipoDano: "fisico",
  especializacoes: [
    { id: "arqueira_precisa", custo: 85 },
    { id: "arqueira_rajada", custo: 85 },
  ],
};
const TORRE_MORTEIRO: FortalezaTorreCatalogo = {
  id: "morteiro",
  custo: 80,
  tipoDano: "fisico",
  especializacoes: [
    { id: "morteiro_metralha", custo: 110 },
    { id: "morteiro_pesado", custo: 110 },
  ],
};
const TORRE_GELO: FortalezaTorreCatalogo = {
  id: "gelo",
  custo: 60,
  tipoDano: "magico",
  especializacoes: [
    { id: "gelo_permafrost", custo: 95 },
    { id: "gelo_fragmentos", custo: 95 },
  ],
};
const TORRE_ESTANDARTE: FortalezaTorreCatalogo = {
  id: "estandarte",
  custo: 70,
  tipoDano: "suporte",
  especializacoes: [
    { id: "estandarte_guerra", custo: 100 },
    { id: "estandarte_tambor", custo: 100 },
  ],
};

const CATALOGO_POR_ID: Record<FortalezaTorreId, FortalezaTorreCatalogo> = {
  arqueira: TORRE_ARQUEIRA,
  morteiro: TORRE_MORTEIRO,
  gelo: TORRE_GELO,
  estandarte: TORRE_ESTANDARTE,
};

/** Torres disponíveis na paleta, na ordem exibida. */
export const FORTALEZA_TORRES: readonly FortalezaTorreCatalogo[] = [
  TORRE_ARQUEIRA,
  TORRE_MORTEIRO,
  TORRE_GELO,
  TORRE_ESTANDARTE,
];

export const FORTALEZA_MAPAS_IDS: readonly FortalezaMapaId[] = [
  "vau_do_rio",
  "serpentina",
  "ultima_muralha",
];

export const FORTALEZA_DIFICULDADES: readonly FortalezaDificuldadeId[] = [
  "facil",
  "normal",
  "dificil",
];

export const FORTALEZA_CONQUISTAS_IDS: readonly FortalezaConquistaId[] = [
  "conquista_onda_10",
  "conquista_vitoria_vau",
  "conquista_vitoria_serpentina",
  "conquista_vitoria_muralha",
  "conquista_lenda",
];

export function torreCatalogo(id: FortalezaTorreId): FortalezaTorreCatalogo {
  return CATALOGO_POR_ID[id];
}

export function mapaState(state: FortalezaState, id: FortalezaMapaId): FortalezaMapa | null {
  return state.mapas.find((mapa) => mapa.id === id) ?? null;
}

export function celulaNoCaminho(mapa: FortalezaMapa, x: number, y: number): boolean {
  return mapa.caminho.some((celula) => celula.x === x && celula.y === y);
}

export function torreNaCelula(
  partida: FortalezaPartida,
  x: number,
  y: number,
): FortalezaTorre | null {
  return partida.torres.find((torre) => torre.x === x && torre.y === y) ?? null;
}

/** Valida localmente se dá para construir a torre na célula (o servidor valida de novo). */
export function statusConstrucao(
  partida: FortalezaPartida,
  mapa: FortalezaMapa,
  tipo: FortalezaTorreId,
  x: number,
  y: number,
): FortalezaConstrucaoStatus {
  if (x < 0 || y < 0 || x >= mapa.colunas || y >= mapa.linhas) return "fora";
  if (celulaNoCaminho(mapa, x, y)) return "caminho";
  if (torreNaCelula(partida, x, y)) return "ocupada";
  if (partida.torres.length >= FORTALEZA_MAX_TORRES) return "limite";
  if (partida.ouro < torreCatalogo(tipo).custo) return "sem_ouro";
  return "ok";
}

export function percentualVida(vida: number, vidaMax: number): number {
  if (!Number.isFinite(vida) || !Number.isFinite(vidaMax) || vidaMax <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((vida / vidaMax) * 100)));
}

export function percentualOnda(onda: number, ondasTotais: number): number {
  if (!Number.isFinite(onda) || !Number.isFinite(ondasTotais) || ondasTotais <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((onda / ondasTotais) * 100)));
}

/** Células dentro do alcance (em décimos de célula, como o backend: 26 = 2,6 células). */
export function celulasNoAlcance(x: number, y: number, alcanceDecimos: number): FortalezaCelula[] {
  const total = alcanceDecimos * alcanceDecimos;
  const celulas: FortalezaCelula[] = [];
  for (let cy = 0; cy < FORTALEZA_LINHAS; cy += 1) {
    for (let cx = 0; cx < FORTALEZA_COLUNAS; cx += 1) {
      if (cx === x && cy === y) continue;
      const dx = (cx - x) * 10;
      const dy = (cy - y) * 10;
      if (dx * dx + dy * dy <= total) {
        celulas.push({ x: cx, y: cy });
      }
    }
  }
  return celulas;
}

export function ordemEspecializacoes(
  torre: FortalezaTorre,
): FortalezaTorreCatalogo["especializacoes"] {
  const catalogo = torreCatalogo(torre.tipo);
  return catalogo.especializacoes.filter((espec) =>
    torre.especializacoesDisponiveis.includes(espec.id),
  );
}

export function podeIniciarDesafio(
  desafio: FortalezaDesafio,
  pago: boolean,
  confirmado: boolean,
): boolean {
  if (!pago) return true;
  return desafio.entradaPaga || confirmado;
}

export function podeResgatarDesafio(desafio: FortalezaDesafio): boolean {
  return desafio.entradaPaga && desafio.venceu && !desafio.resgatado;
}

export function contarEventos(
  eventos: readonly FortalezaEvento[],
): Record<FortalezaEventoTipo, number> {
  const contagem: Record<FortalezaEventoTipo, number> = {
    abate: 0,
    vazamento: 0,
    cura: 0,
    invocacao: 0,
  };
  for (const evento of eventos) {
    contagem[evento.tipo] += 1;
  }
  return contagem;
}
