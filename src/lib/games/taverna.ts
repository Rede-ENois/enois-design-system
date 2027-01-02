import type { TavernaFuncionario } from "../../types/domain/games/taverna-funcionario.js";
import type { TavernaMelhoriaConfig } from "../../types/domain/games/taverna-melhoria-config.js";
import type { TavernaMelhoriaId } from "../../types/domain/games/taverna-melhoria-id.js";
import type { TavernaMelhoria } from "../../types/domain/games/taverna-melhoria.js";
import type { TavernaObjetivo } from "../../types/domain/games/taverna-objetivo.js";
import type { TavernaPreview } from "../../types/domain/games/taverna-preview.js";
import type { TavernaState } from "../../types/domain/games/taverna-state.js";

/** Mesmas constantes do backend (TavernaIdleService): 1 Faísca = 1.000 mf, teto offline 8 h. */
export const TAVERNA_MS_PER_HOUR = 3_600_000;
export const TAVERNA_MAX_OFFLINE_MS = 8 * TAVERNA_MS_PER_HOUR;

export const TAVERNA_MELHORIAS: Record<TavernaMelhoriaId, TavernaMelhoriaConfig> = {
  mesas: { inicial: 1, maximo: 25, custoBase: 15, crescimento: 1.6, producaoPorNivel: 60 },
  cozinha: { inicial: 0, maximo: 20, custoBase: 40, crescimento: 1.7, producaoPorNivel: 45 },
  adega: { inicial: 0, maximo: 20, custoBase: 60, crescimento: 1.75, producaoPorNivel: 30 },
};

/** Custo em moedas da taverna do próximo nível (mesma curva do servidor). */
export function custoMelhoria(id: TavernaMelhoriaId, nivel: number): number {
  const config = TAVERNA_MELHORIAS[id];
  return Math.round(config.custoBase * Math.pow(config.crescimento, nivel - config.inicial));
}

/** Produção base por hora de uma linha de melhoria no nível informado. */
export function producaoMelhoria(id: TavernaMelhoriaId, nivel: number): number {
  return TAVERNA_MELHORIAS[id].producaoPorNivel * nivel;
}

function limitar(valor: number, minimo: number, maximo: number): number {
  return Math.max(minimo, Math.min(maximo, valor));
}

/**
 * Prévia do tick desde o snapshot: soma moedas/reputação a partir das taxas por hora, com teto
 * de 8 h offline, e avança os objetivos de moedas/reputação até o alvo. O servidor é quem grava.
 */
export function previewTaverna(state: TavernaState, elapsedMs: number): TavernaPreview {
  const elapsed = limitar(
    Math.floor(Number.isFinite(elapsedMs) ? elapsedMs : 0),
    0,
    TAVERNA_MAX_OFFLINE_MS,
  );
  const ganhoMoedas = Math.floor(
    (Math.max(0, state.moedasPorHora) * elapsed) / TAVERNA_MS_PER_HOUR,
  );
  const ganhoReputacao = Math.floor(
    (Math.max(0, state.reputacaoPorHora) * elapsed) / TAVERNA_MS_PER_HOUR,
  );
  const objetivos = state.objetivos.map((objetivo) => {
    let progresso = limitar(objetivo.progresso, 0, objetivo.alvo);
    if (objetivo.id === "moedas") {
      progresso = Math.min(objetivo.alvo, progresso + ganhoMoedas);
    } else if (objetivo.id === "reputacao") {
      progresso = Math.min(objetivo.alvo, progresso + ganhoReputacao);
    }
    return {
      ...objetivo,
      progresso,
      concluido: objetivo.concluido || progresso >= objetivo.alvo,
    };
  });
  return {
    moedas: state.moedas + ganhoMoedas,
    reputacao: state.reputacao + ganhoReputacao,
    ganhoMoedas,
    ganhoReputacao,
    objetivos,
  };
}

/** Pode comprar o próximo nível? Respeita custo ausente/nulo e o teto da linha. */
export function podeMelhorar(melhoria: TavernaMelhoria, moedas: number): boolean {
  if (melhoria.nivel >= melhoria.nivelMax || melhoria.proximoCusto === null) return false;
  return moedas >= melhoria.proximoCusto;
}

/** O requisito de melhoria/nível de um funcionário já foi cumprido? */
export function requisitoCumprido(
  funcionario: TavernaFuncionario,
  melhorias: readonly TavernaMelhoria[],
): boolean {
  if (funcionario.requisitoMelhoria === null) return true;
  const requisitoNivel = funcionario.requisitoNivel ?? 0;
  const melhoria = melhorias.find((item) => item.id === funcionario.requisitoMelhoria);
  return (melhoria?.nivel ?? 0) >= requisitoNivel;
}

export function podeContratar(
  funcionario: TavernaFuncionario,
  melhorias: readonly TavernaMelhoria[],
  moedas: number,
): boolean {
  return (
    !funcionario.contratado &&
    requisitoCumprido(funcionario, melhorias) &&
    moedas >= funcionario.custo
  );
}

export function podeResgatar(objetivo: TavernaObjetivo): boolean {
  return objetivo.concluido && !objetivo.resgatado;
}

/** Progresso do objetivo em porcentagem inteira (0–100), protegido contra alvo zero. */
export function percentualObjetivo(objetivo: TavernaObjetivo): number {
  if (objetivo.alvo <= 0) return 0;
  return limitar(Math.round((objetivo.progresso / objetivo.alvo) * 100), 0, 100);
}

/** Converte milésimos de Faísca (mf) em Faíscas decimais para exibição. */
export function faiscasDeMf(amountMf: number): number {
  return Math.max(0, amountMf) / 1000;
}
