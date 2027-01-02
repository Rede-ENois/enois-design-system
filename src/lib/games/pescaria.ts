import type { PescariaCompraStatus } from "../../types/domain/games/pescaria-compra-status.js";
import type { PescariaConquistaId } from "../../types/domain/games/pescaria-conquista-id.js";
import type { PescariaConquista } from "../../types/domain/games/pescaria-conquista.js";
import type { PescariaDesafio } from "../../types/domain/games/pescaria-desafio.js";
import type { PescariaEquipamentoCategoria } from "../../types/domain/games/pescaria-equipamento-categoria.js";
import type { PescariaEquipamentoId } from "../../types/domain/games/pescaria-equipamento-id.js";
import type { PescariaEquipamento } from "../../types/domain/games/pescaria-equipamento.js";
import type { PescariaJogador } from "../../types/domain/games/pescaria-jogador.js";
import type { PescariaLance } from "../../types/domain/games/pescaria-lance.js";
import type { PescariaLivroItem } from "../../types/domain/games/pescaria-livro-item.js";
import type { PescariaLocalCatalogo } from "../../types/domain/games/pescaria-local-catalogo.js";
import type { PescariaLocalId } from "../../types/domain/games/pescaria-local-id.js";
import type { PescariaPeixeCatalogo } from "../../types/domain/games/pescaria-peixe-catalogo.js";
import type { PescariaPeixeId } from "../../types/domain/games/pescaria-peixe-id.js";
import type { PescariaState } from "../../types/domain/games/pescaria-state.js";
import type { PescariaZonaParada } from "../../types/domain/games/pescaria-zona-parada.js";

/** Mesmas constantes do PescariaCatalogo no backend (jogo 20). */
export const PESCARIA_SACO_CAPACIDADE = 20;
export const PESCARIA_MAX_REACAO_MS = 10_000;
export const PESCARIA_TENTATIVAS_DESAFIO = 3;
export const PESCARIA_ENTRADA_MF = 1_000;
export const PESCARIA_PREMIO_MF = 2_000;
export const PESCARIA_NIVEL_MAX = 20;
export const PESCARIA_MAX_XP = 8_550;
export const PESCARIA_ATRASO_MIN_MS = 650;
export const PESCARIA_ATRASO_MAX_MS = 1_500;
export const PESCARIA_FISGA_POR_FORCA_MS = 110;
export const PESCARIA_JANELA_MIN_MS = 260;
export const PESCARIA_RECOLHIDA_BASE_MS = 1_100;
export const PESCARIA_RECOLHIDA_POR_FORCA_MS = 150;
export const PESCARIA_ZONA_BASE_PERCENT = 34;
export const PESCARIA_ZONA_POR_FORCA_PERCENT = 4;
export const PESCARIA_ZONA_PERFEITA_PERCENT = 40;

export const PESCARIA_PEIXES: readonly PescariaPeixeCatalogo[] = [
  {
    id: "lambari_prateado",
    localId: "lago_tranquilo",
    raridade: "comum",
    forca: 1,
    tamanhoMinCm: 8,
    tamanhoMaxCm: 16,
    xp: 8,
    conchas: 4,
    valorBaseMf: 120,
    pontosBase: 10,
  },
  {
    id: "traira_pintada",
    localId: "lago_tranquilo",
    raridade: "comum",
    forca: 2,
    tamanhoMinCm: 25,
    tamanhoMaxCm: 55,
    xp: 14,
    conchas: 7,
    valorBaseMf: 180,
    pontosBase: 14,
  },
  {
    id: "tilapia_do_lago",
    localId: "lago_tranquilo",
    raridade: "rara",
    forca: 2,
    tamanhoMinCm: 18,
    tamanhoMaxCm: 38,
    xp: 26,
    conchas: 14,
    valorBaseMf: 380,
    pontosBase: 30,
  },
  {
    id: "pirarucu_dourado",
    localId: "lago_tranquilo",
    raridade: "lendaria",
    forca: 4,
    tamanhoMinCm: 90,
    tamanhoMaxCm: 160,
    xp: 65,
    conchas: 50,
    valorBaseMf: 1_400,
    pontosBase: 120,
  },
  {
    id: "pacu_do_rio",
    localId: "rio_serpentino",
    raridade: "comum",
    forca: 2,
    tamanhoMinCm: 20,
    tamanhoMaxCm: 40,
    xp: 12,
    conchas: 5,
    valorBaseMf: 150,
    pontosBase: 12,
  },
  {
    id: "pintado",
    localId: "rio_serpentino",
    raridade: "comum",
    forca: 3,
    tamanhoMinCm: 40,
    tamanhoMaxCm: 85,
    xp: 18,
    conchas: 9,
    valorBaseMf: 220,
    pontosBase: 18,
  },
  {
    id: "dourado_do_rio",
    localId: "rio_serpentino",
    raridade: "epica",
    forca: 3,
    tamanhoMinCm: 45,
    tamanhoMaxCm: 95,
    xp: 45,
    conchas: 28,
    valorBaseMf: 750,
    pontosBase: 70,
  },
  {
    id: "surubim_lendario",
    localId: "rio_serpentino",
    raridade: "lendaria",
    forca: 4,
    tamanhoMinCm: 100,
    tamanhoMaxCm: 180,
    xp: 75,
    conchas: 60,
    valorBaseMf: 1_600,
    pontosBase: 130,
  },
  {
    id: "robalo_prateado",
    localId: "mare_profundo",
    raridade: "comum",
    forca: 3,
    tamanhoMinCm: 30,
    tamanhoMaxCm: 70,
    xp: 16,
    conchas: 8,
    valorBaseMf: 190,
    pontosBase: 16,
  },
  {
    id: "badejo",
    localId: "mare_profundo",
    raridade: "comum",
    forca: 3,
    tamanhoMinCm: 35,
    tamanhoMaxCm: 75,
    xp: 20,
    conchas: 10,
    valorBaseMf: 230,
    pontosBase: 20,
  },
  {
    id: "garoupa_azul",
    localId: "mare_profundo",
    raridade: "rara",
    forca: 4,
    tamanhoMinCm: 50,
    tamanhoMaxCm: 110,
    xp: 34,
    conchas: 20,
    valorBaseMf: 480,
    pontosBase: 40,
  },
  {
    id: "peixe_espada",
    localId: "mare_profundo",
    raridade: "lendaria",
    forca: 4,
    tamanhoMinCm: 140,
    tamanhoMaxCm: 260,
    xp: 85,
    conchas: 70,
    valorBaseMf: 1_800,
    pontosBase: 150,
  },
];

export const PESCARIA_LOCAIS: readonly PescariaLocalCatalogo[] = [
  {
    id: "lago_tranquilo",
    nivelRequerido: 1,
    especies: ["lambari_prateado", "traira_pintada", "tilapia_do_lago", "pirarucu_dourado"],
  },
  {
    id: "rio_serpentino",
    nivelRequerido: 3,
    especies: ["pacu_do_rio", "pintado", "dourado_do_rio", "surubim_lendario"],
  },
  {
    id: "mare_profundo",
    nivelRequerido: 5,
    especies: ["robalo_prateado", "badejo", "garoupa_azul", "peixe_espada"],
  },
];

export const PESCARIA_CONQUISTAS_IDS: readonly PescariaConquistaId[] = [
  "conquista_primeira_pescaria",
  "conquista_5_especies",
  "conquista_10_especies",
  "conquista_lendario",
  "conquista_livro_completo",
];

export const PESCARIA_CATEGORIAS: readonly PescariaEquipamentoCategoria[] = [
  "vara",
  "linha",
  "isca",
];

const PEIXES_POR_ID = new Map(PESCARIA_PEIXES.map((peixe) => [peixe.id, peixe]));
const LOCAIS_POR_ID = new Map(PESCARIA_LOCAIS.map((local) => [local.id, local]));

export function peixeCatalogo(id: PescariaPeixeId): PescariaPeixeCatalogo {
  const peixe = PEIXES_POR_ID.get(id);
  if (!peixe) throw new Error(`Peixe desconhecido: ${id}`);
  return peixe;
}

export function localCatalogo(id: PescariaLocalId): PescariaLocalCatalogo {
  const local = LOCAIS_POR_ID.get(id);
  if (!local) throw new Error(`Local desconhecido: ${id}`);
  return local;
}

export function peixesDoLocal(localId: PescariaLocalId): PescariaPeixeCatalogo[] {
  return localCatalogo(localId).especies.map((id) => peixeCatalogo(id));
}

/** XP acumulado necessário para alcançar o nível (espelho de PescariaCatalogo.xpParaNivel). */
export function xpParaNivel(nivel: number): number {
  if (nivel <= 1) return 0;
  const n = Math.min(Math.floor(nivel), PESCARIA_NIVEL_MAX);
  return (45 * (n - 1) * n) / 2;
}

export function nivelParaXp(xp: number): number {
  const seguro = Math.max(0, Math.floor(xp));
  let nivel = 1;
  while (nivel < PESCARIA_NIVEL_MAX && seguro >= xpParaNivel(nivel + 1)) nivel += 1;
  return nivel;
}

export function xpProximoNivel(xp: number): number | null {
  const nivel = nivelParaXp(xp);
  return nivel >= PESCARIA_NIVEL_MAX ? null : xpParaNivel(nivel + 1);
}

export function percentualXp(jogador: PescariaJogador): number {
  const alvo = jogador.xpProximoNivel;
  if (alvo === null) return 100;
  const faixa = alvo - jogador.xpNivelAtual;
  if (faixa <= 0) return 0;
  const progresso = (jogador.xp - jogador.xpNivelAtual) / faixa;
  return Math.max(0, Math.min(100, Math.round(progresso * 100)));
}

/** Janela de fisga em ms: encurta com a força do peixe e cresce com a linha. */
export function janelaFisgaMs(forca: number, linhaPercentual: number): number {
  const base = Math.max(
    PESCARIA_JANELA_MIN_MS,
    950 - Math.max(0, forca) * PESCARIA_FISGA_POR_FORCA_MS,
  );
  const pct = Number.isFinite(linhaPercentual) ? Math.max(1, linhaPercentual) : 100;
  return Math.max(PESCARIA_JANELA_MIN_MS, Math.floor((base * pct) / 100));
}

export function duracaoRecolhidaMs(forca: number): number {
  return PESCARIA_RECOLHIDA_BASE_MS + PESCARIA_RECOLHIDA_POR_FORCA_MS * Math.max(0, forca);
}

/** Largura da zona de recolhimento em permille (0..1000): menor para peixes fortes. */
export function larguraZonaPermille(forca: number, varaPercentual: number): number {
  const base = PESCARIA_ZONA_BASE_PERCENT - PESCARIA_ZONA_POR_FORCA_PERCENT * Math.max(0, forca);
  const pct = Number.isFinite(varaPercentual) ? Math.max(1, varaPercentual) : 100;
  const largura = Math.floor((base * 10 * pct) / 100);
  return Math.max(80, Math.min(700, largura));
}

/** Posição do marcador (permille 0..1000) no decorrer da barra de recolhimento. */
export function posicaoRecolhida(elapsedMs: number, duracaoMs: number): number {
  if (!Number.isFinite(elapsedMs) || !Number.isFinite(duracaoMs) || duracaoMs <= 0) return 0;
  const fracao = Math.max(0, Math.min(1, elapsedMs / duracaoMs));
  return Math.round(fracao * 1_000);
}

/** Onde a parada do marcador caiu: miolo perfeito, zona boa ou fora. */
export function zonaDaParada(lance: PescariaLance, posicao: number): PescariaZonaParada {
  const { zonaInicio, zonaFim, zonaPerfeitaInicio, zonaPerfeitaFim } = lance;
  if (zonaInicio === null || zonaFim === null) return "fora";
  if (posicao < zonaInicio || posicao > zonaFim) return "fora";
  if (
    zonaPerfeitaInicio !== null &&
    zonaPerfeitaFim !== null &&
    posicao >= zonaPerfeitaInicio &&
    posicao <= zonaPerfeitaFim
  ) {
    return "perfeita";
  }
  return "boa";
}

/** Tempo de reação desde a mordida (0 se a pessoa adiantou o toque). */
export function reacaoFisgaMs(elapsedMs: number, atrasoMs: number): number {
  if (!Number.isFinite(elapsedMs) || !Number.isFinite(atrasoMs)) return 0;
  return Math.max(0, Math.min(PESCARIA_MAX_REACAO_MS, Math.round(elapsedMs - atrasoMs)));
}

/** Pontuação de coleção: Σ (pontosBase + maiorCm) das espécies já capturadas. */
export function pontuacaoColecao(livro: readonly PescariaLivroItem[]): number {
  let total = 0;
  for (const item of livro) {
    if (!item.capturado) continue;
    const base = PEIXES_POR_ID.get(item.peixeId)?.pontosBase ?? 0;
    total += base + Math.max(0, item.maiorCm);
  }
  return total;
}

export function statusCompraEquipamento(
  equipamento: PescariaEquipamento,
  conchas: number,
): PescariaCompraStatus {
  if (equipamento.owned) return "owned";
  return conchas >= equipamento.custoConchas ? "ok" : "sem_conchas";
}

export function podeIniciarDesafioPescaria(
  state: PescariaState,
  pago: boolean,
  confirmado: boolean,
): boolean {
  const desafio = state.desafio;
  if (state.lance !== null || desafio.ativo) return false;
  if (desafio.venceu || desafio.resgatado) return false;
  if (state.saco.length >= state.sacoCapacidade) return false;
  if (pago && !desafio.entradaPaga && !confirmado) return false;
  return true;
}

export function podeResgatarDesafioPescaria(desafio: PescariaDesafio): boolean {
  return desafio.entradaPaga && desafio.venceu && !desafio.resgatado;
}

export function podeResgatarConquista(conquista: PescariaConquista): boolean {
  return conquista.alcancada && !conquista.resgatada;
}

/** Melhor equipamento possuído da categoria (ou o primeiro do catálogo como reserva). */
export function melhorEquipamento(
  state: PescariaState,
  categoria: PescariaEquipamentoCategoria,
): PescariaEquipamento {
  const lista = state.equipamentos.filter((item) => item.categoria === categoria);
  const possuidos = lista.filter((item) => item.owned).sort((a, b) => b.tier - a.tier);
  return possuidos[0] ?? lista[0]!;
}

export function equipamentoPorId(
  state: PescariaState,
  id: PescariaEquipamentoId,
): PescariaEquipamento | null {
  return state.equipamentos.find((item) => item.id === id) ?? null;
}
