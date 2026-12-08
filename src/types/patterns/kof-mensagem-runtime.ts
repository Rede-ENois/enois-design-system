import { PROTOCOLO_KOF } from "../../patterns/html-frame/kof/protocolo.js";

import type { RuntimeKof } from "./kof-runtime.js";

/** Pai → quadro: o interpretador conferido, para o quadro importar depois de ver o SHA-256. */
export interface MensagemRuntime {
  protocolo: typeof PROTOCOLO_KOF;
  tipo: "KOF_RUNTIME";
  token: string;
  runtime: RuntimeKof;
}
