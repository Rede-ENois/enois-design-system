/** Onde vive o quadro do KofScript: a origem de conteúdo e os caminhos dos três arquivos. */
export interface OrigemKof {
  /** A origem que serve `kof/kof-sandbox.html` (a origem de conteúdo das páginas). */
  origem: string;
  /** Onde está o quadro, relativo à origem (o front serve em `/kof/`). */
  caminhoQuadro: string;
  /** Onde está o interpretador, relativo à origem. */
  caminhoRuntime: string;
  /** Onde está o registro da versão (SHA-256 e licença), relativo à origem. */
  caminhoPacote: string;
}
