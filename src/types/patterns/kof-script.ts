/**
 * Um `<script type="text/kof">` encontrado no HTML de uma página: onde ele está e o que tem
 * dentro. `extrairScriptsKof` (em `src/patterns/html-frame/kof/leitura.ts`) é quem preenche.
 */
export interface ScriptKof {
  /** O texto entre as tags, exatamente como veio. */
  codigo: string;
  /** Linha (1-based) onde `</script>` fecha (sem fechamento: a última do HTML). */
  linhaFinal: number;
  /** Linha (1-based) onde a tag `<script` abre. */
  linhaInicial: number;
  /** Posição (0-based) do início da tag `<script`. */
  inicioTag: number;
  /** Posição (0-based) justo depois de `</script>` (ou do fim do HTML, sem fechamento). */
  fimTag: number;
}
