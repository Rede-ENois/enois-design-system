import type { CodeTokenKind } from "./code-token-kind.js";

/**
 * Pedaço contíguo do código com um papel sintático. A concatenação dos `text` de uma lista é o
 * código original, caractere por caractere — é o que garante copiar/Selecionar sem surpresa.
 */
export type CodeToken = {
  text: string;
  kind: CodeTokenKind;
};
