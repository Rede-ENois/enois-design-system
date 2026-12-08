/**
 * Tipos de mensagem do pai (`KofHtmlFrame`) para o quadro: iniciar a página, entregar o
 * interpretador, ou pedir re-anúncio (`KOF_PONTE`, sem dados além do envelope).
 */
export type TipoMensagemPai = "KOF_INICIAR" | "KOF_RUNTIME" | "KOF_PONTE";
