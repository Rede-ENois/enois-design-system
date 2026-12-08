import type { MensagemIniciar } from "./kof-mensagem-iniciar.js";
import type { MensagemRuntime } from "./kof-mensagem-runtime.js";

/** Qualquer mensagem do pai para o quadro (o `KOF_PONTE` cru fica no envelope do lado do quadro). */
export type MensagemPai = MensagemIniciar | MensagemRuntime;
