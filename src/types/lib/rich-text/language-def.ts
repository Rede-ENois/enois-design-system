import type { CodeTokenKind } from "./code-token-kind.js";
import type { HighlightRule } from "./highlight-rule.js";

/**
 * Gramática de uma linguagem para o realce: regras na ordem em que são tentadas e a tabela de
 * palavras (palavra → papel). `fold` procura também em minúsculas — é o SQL, que se escreve dos
 * dois jeitos.
 */
export type LanguageDef = {
  rules: HighlightRule[];
  words?: Record<string, CodeTokenKind>;
  fold?: boolean;
};
