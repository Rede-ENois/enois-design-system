/** Papel sintático de um trecho de código destacado; `plain` é o texto que não é nada disso. */
export type CodeTokenKind =
  | "plain"
  | "keyword"
  | "type"
  | "literal"
  | "builtin"
  | "function"
  | "string"
  | "comment"
  | "number"
  | "operator";
