import { PROTOCOLO_KOF } from "../../patterns/html-frame/kof/protocolo.js";

/** Pai → quadro: abre a conversa com o HTML da página e o teto de passos por script. */
export interface MensagemIniciar {
  protocolo: typeof PROTOCOLO_KOF;
  tipo: "KOF_INICIAR";
  token: string;
  /** HTML já sanitizado pelo backend (com os `<script type="text/kof">` dentro). */
  html: string;
  /** Passos do interpretador por script. */
  tetoDePassos: number;
}
