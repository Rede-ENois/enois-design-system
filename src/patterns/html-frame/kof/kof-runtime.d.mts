/**
 * A porta do `kof-runtime.mjs` (gerado por `scripts/kof-runtime.mjs`): o interpretador oficial do
 * Playground com o nosso invólucro de teto de passos e o adaptador `ui` do quadro. O miolo é
 * minificado — este arquivo declara só o que o quadro usa; o comportamento é provado em
 * `kof-runtime.test.ts` e `ui-runtime.test.ts`.
 */
export declare const VERSAO: string;

/** Os limites da interação com o DOM, iguais no quadro, no CI e na documentação. */
export declare const LIMITES_UI: Readonly<{
  passosPorScript: number;
  ouvintes: number;
  elementos: number;
  operacoesPorSegundo: number;
  eventosPorSegundo: number;
  passosPorOperacao: number;
}>;

/** O evento que um retorno está atendendo, como objeto Kof com `id`, `valor`, `chave` e `enter`. */
export interface EventoDoQuadro {
  id: string;
  valor: string;
  chave: string;
  enter: boolean;
}

export declare function formatarKof(valor: unknown): string;
export declare function formatarErroKof(erro: unknown): string;
export declare function tetoDoScript(): number;
export declare function seloHospedeiro<T>(valor: T): T;
export declare function ehHospedeiro(valor: unknown): boolean;
export declare function erroUi(mensagem: string, codigo: string): Error;
export declare function uiSemDom(): object;

/** A instância viva de um script: é ela que os ouvintes chamam pelo `invocarKof`. */
export declare interface InstanciaKof {
  desligar(): void;
  step: number;
  deadline: number;
  /** O teto de passos do script (o oficial lê `MAX_STEPS` da instância). */
  constructor: { readonly MAX_STEPS: number };
}

export declare function executarKof(
  codigo: string,
  opcoes?: { maxPassos?: number; ui?: object | ((instancia: InstanciaKof) => object) },
): Promise<{ output: string; error?: string; instancia: InstanciaKof | null }>;

export declare function invocarKof(
  instancia: InstanciaKof | null,
  retorno: unknown,
  opcoes?: { linha?: number; atual?: EventoDoQuadro | null },
): Promise<unknown>;

export declare function eventoAtual(instancia: InstanciaKof | null): object | null;
