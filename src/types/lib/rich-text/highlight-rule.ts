import type { CodeTokenKind } from "./code-token-kind.js";

/**
 * Regra do tokenizador: `re` é sticky e tenta na posição atual; `id` é interno — o identificador
 * casa aqui e o tokenizador decide o papel pela tabela de palavras da linguagem.
 */
export type HighlightRule = {
  kind: CodeTokenKind | "id";
  re: RegExp;
};
