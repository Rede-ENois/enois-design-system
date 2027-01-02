import type { MinaMelhoriaId } from "../../types/domain/games/mina-melhoria-id.js";
import type { MinaPreview } from "../../types/domain/games/mina-preview.js";
import type { MinaState } from "../../types/domain/games/mina-state.js";

/** Mesmas constantes do backend (MinaIdleCatalogo): 8 h de teto offline e 25 cliques por ação. */
export const MINA_MS_PER_HOUR = 3_600_000;
export const MINA_MAX_OFFLINE_MS = 8 * MINA_MS_PER_HOUR;
export const MINA_MAX_CLIQUES = 25;
export const MINA_INTERVALO_CHEFE = 5;
export const MINA_MAX_RELIQUIAS = 10;

const MELHORIAS: Record<
  MinaMelhoriaId,
  { inicial: number; maximo: number; custoBase: number; crescimento: number }
> = {
  picareta: { inicial: 1, maximo: 20, custoBase: 15, crescimento: 1.55 },
  aprendiz: { inicial: 0, maximo: 25, custoBase: 30, crescimento: 1.55 },
  duende: { inicial: 0, maximo: 15, custoBase: 300, crescimento: 1.65 },
  forja: { inicial: 0, maximo: 10, custoBase: 1, crescimento: 1 },
};

/** Custo do próximo nível em minério ou cristais (forja); mesma curva do servidor. */
export function custoMelhoriaMina(id: MinaMelhoriaId, nivel: number): number {
  if (id === "forja") return nivel + 1;
  const config = MELHORIAS[id];
  return Math.round(config.custoBase * Math.pow(config.crescimento, nivel - config.inicial));
}

/** Custo em minério para abrir a profundidade seguinte (1..50). */
export function custoProfundidadeMina(proxima: number): number {
  return Math.round(20 * Math.pow(1.32, proxima - 1));
}

export function ehChefeMina(profundidade: number): boolean {
  return profundidade > 0 && profundidade % MINA_INTERVALO_CHEFE === 0;
}

export function chefeMaxHpMina(profundidade: number): number {
  return 25 * profundidade;
}

export function cristaisChefeMina(profundidade: number): number {
  return 1 + Math.floor(profundidade / 10);
}

export function reliquiaIdMina(profundidade: number): string {
  return `reliquia_${profundidade}`;
}

/** Percentual de produção/poder: 100% + 25% por forja + 5% por relíquia. */
export function percentualMina(forjaNivel: number, reliquias: number): number {
  return 100 + 25 * Math.max(0, forjaNivel) + 5 * Math.max(0, reliquias);
}

export function poderPorCliqueMina(picaretaNivel: number, percentual: number): number {
  return Math.max(1, Math.floor((Math.max(0, picaretaNivel) * Math.max(0, percentual)) / 100));
}

function limitar(valor: number, minimo: number, maximo: number): number {
  return Math.max(minimo, Math.min(maximo, valor));
}

/** Prévia local do minério produzido desde o snapshot, com teto offline de 8 h. */
export function previewMina(state: MinaState, elapsedMs: number): MinaPreview {
  const elapsed = limitar(
    Math.floor(Number.isFinite(elapsedMs) ? elapsedMs : 0),
    0,
    MINA_MAX_OFFLINE_MS,
  );
  const ganho = Math.floor((Math.max(0, state.minerioPorHora) * elapsed) / MINA_MS_PER_HOUR);
  return { minerio: state.minerio + ganho, ganhoMinerio: ganho };
}

/** Percentual restante de vida do chefe ativo (0 sem chefe). */
export function vidaChefePercentual(state: MinaState): number {
  if (state.chefeHp <= 0 || state.chefeMaxHp <= 0) return 0;
  return limitar(Math.round((state.chefeHp / state.chefeMaxHp) * 100), 0, 100);
}

/** Cliques necessários para quebrar o chefe ativo com o poder atual. */
export function cliquesParaQuebrarChefe(state: MinaState): number {
  if (state.chefeHp <= 0) return 0;
  return Math.ceil(state.chefeHp / Math.max(1, state.poderPorClique));
}

/** Próxima profundidade a abrir e seu custo em minério. */
export function proximaProfundidadeMina(state: MinaState): { profundidade: number; custo: number } {
  const proxima = Math.min(state.profundidadeMax, state.profundidade + 1);
  return { profundidade: proxima, custo: custoProfundidadeMina(proxima) };
}
