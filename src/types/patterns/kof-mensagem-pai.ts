import type { MensagemIniciar } from "./kof-mensagem-iniciar.js";
import type { MensagemPonte } from "./kof-mensagem-ponte.js";
import type { MensagemRuntime } from "./kof-mensagem-runtime.js";

/** Qualquer mensagem do pai para o quadro: o inicio com o token, o runtime, e o pedido de anuncio. */
export type MensagemPai = MensagemIniciar | MensagemRuntime | MensagemPonte;
