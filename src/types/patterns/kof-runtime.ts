/** O interpretador oficial em trânsito: texto, prova de integridade e versão identificável. */
export interface RuntimeKof {
  /** O texto do `kof-runtime.mjs`. */
  texto: string;
  /** SHA-256 (hex) do texto, do `pacote.json` do build. */
  sha256: string;
  /** Versão do Kof (ex.: `0.8.1`), mostrada junto da saída. */
  versao: string;
}
