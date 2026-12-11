import { PROTOCOLO_KOF } from "../../patterns/html-frame/kof/protocolo.js";

/**
 * O pedido de anuncio (`KOF_PONTE`). O primeiro anuncio do quadro vai SEM token (a ponte do
 * documento anuncia antes de haver conversa), entao este pedido tambem vai sem: e so "voce esta ai?".
 */
export interface MensagemPonte {
  protocolo: typeof PROTOCOLO_KOF;
  tipo: "KOF_PONTE";
  token: null;
}
