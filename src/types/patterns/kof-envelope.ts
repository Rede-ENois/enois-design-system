import { PROTOCOLO_KOF } from "../../patterns/html-frame/kof/protocolo.js";

import type { TipoMensagemQuadro } from "./kof-tipo-mensagem-quadro.js";

/** Parte comum a toda mensagem do quadro: protocolo, tipo e o token da conversa. */
export interface KofEnvelope {
  protocolo: typeof PROTOCOLO_KOF;
  tipo: TipoMensagemQuadro;
  token: string;
}
