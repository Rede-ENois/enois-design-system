/**
 * De onde o app tira os três arquivos do KofScript (versão 0.50 do contrato).
 *
 * O quadro roda na PRÓPRIA origem do app: o documento (`/kof/kof-sandbox.html`) e o interpretador
 * vêm daí, e o iframe é `sandbox="allow-scripts allow-forms"` sem `allow-same-origin` — a origem do documento é
 * opaca, e por isso o quadro não alcança cookie, storage nem DOM. Nenhuma superfície depende de
 * origem de conteúdo.
 */
export interface OrigemKof {
  /**
   * A origem do app (`https://enois.ia.br`). Vazia = a própria origem do documento: os caminhos
   * relativos resolvem nela, que é o caso normal.
   */
  origem: string;
  /** O interpretador oficial, relativo à origem (o front serve em `/kof/`). */
  caminhoRuntime: string;
  /** O registro da versão (SHA-256 e licença), relativo à origem. */
  caminhoPacote: string;
}
