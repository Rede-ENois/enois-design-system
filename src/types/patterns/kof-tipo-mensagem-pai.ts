import { PROTOCOLO_KOF } from "../../patterns/html-frame/kof/protocolo.js";

/**
 * Tipos de mensagem do pai (`KofHtmlFrame`) para o quadro: iniciar a página, entregar o
 * interpretador, pedir re-anúncio (`KOF_PONTE`, sem dados além do envelope) ou dizer o tema do app
 * (`KOF_TEMA`).
 */
export type TipoMensagemPai = "KOF_INICIAR" | "KOF_RUNTIME" | "KOF_PONTE" | "KOF_TEMA";
