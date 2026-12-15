import type { MensagemIniciar } from "./kof-mensagem-iniciar.js";
import type { MensagemPonte } from "./kof-mensagem-ponte.js";
import type { MensagemRuntime } from "./kof-mensagem-runtime.js";
import type { MensagemTema } from "./kof-mensagem-tema.js";

/** Qualquer mensagem do pai para o quadro: o inicio com o token, o runtime, o pedido de anuncio e o tema. */
export type MensagemPai = MensagemIniciar | MensagemRuntime | MensagemPonte | MensagemTema;
