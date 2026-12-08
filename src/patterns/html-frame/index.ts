export { SandboxedHtmlFrame } from "./sandboxed-html-frame.js";
export { contentHeight } from "./html-frame-height.js";
export { syncFrameTheme } from "./sync-frame-theme.js";
export { useFrameTheme } from "./use-frame-theme.js";
export type { SandboxedHtmlFrameProps } from "../../types/patterns/sandboxed-html-frame-props.js";
export { KofHtmlFrame } from "./kof/kof-html-frame.js";
export { extrairScriptsKof, linhaDe, removerScriptsKof } from "./kof/leitura.js";
export {
  LIMITES_KOF,
  ORIGEM_KOF_PADRAO,
  PROTOCOLO_KOF,
  buscarSemCredencial,
  mensagemDoQuadro,
  prepararRuntime,
  urlDoQuadro,
  urlDoRuntime,
  urlDoPacote,
} from "./kof/protocolo.js";
export type { ScriptKof } from "../../types/patterns/kof-script.js";
export type { KofHtmlFrameProps } from "../../types/patterns/kof-html-frame-props.js";
export type { OrigemKof } from "../../types/patterns/kof-origem.js";
export type { ResultadoKof } from "../../types/patterns/kof-resultado.js";
export type { RuntimeKof } from "../../types/patterns/kof-runtime.js";
export type { PacoteKof } from "../../types/patterns/kof-pacote.js";
export type { MensagemQuadro } from "../../types/patterns/kof-mensagem-quadro.js";
export type { MensagemPai } from "../../types/patterns/kof-mensagem-pai.js";
export type { MensagemIniciar } from "../../types/patterns/kof-mensagem-iniciar.js";
export type { MensagemRuntime } from "../../types/patterns/kof-mensagem-runtime.js";
