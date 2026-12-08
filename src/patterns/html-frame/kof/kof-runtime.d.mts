/**
 * A porta do `kof-runtime.mjs` (gerado por `scripts/kof-runtime.mjs`): o interpretador oficial do
 * Playground com o nosso invólucro de teto de passos. O miolo é minificado — este arquivo declara
 * só o que o quadro usa; o comportamento é provado em `kof-runtime.test.ts`.
 */
export declare const VERSAO: string;

export declare function executarKof(
  codigo: string,
  opcoes?: { maxPassos?: number },
): Promise<{ output: string; error?: string }>;
