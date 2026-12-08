/** Resultado de UM script Kof, do jeito que o quadro o devolve ao pai (`KOF_RESULTADO`). */
export interface ResultadoKof {
  /** Posição do script entre os scripts Kof da página (0 = primeiro). */
  indice: number;
  /** O que o script escreveu (`print`), do jeito que o interpretador devolve. */
  output: string;
  /** O erro, com a linha do HTML no fim; `null` quando deu tudo certo. */
  error: string | null;
  /** Linha (1-based) da tag `<script` no HTML. */
  linha: number | null;
}
