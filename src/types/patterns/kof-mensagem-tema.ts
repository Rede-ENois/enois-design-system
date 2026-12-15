import { PROTOCOLO_KOF } from "../../patterns/html-frame/kof/protocolo.js";

import type { ThemeName } from "./theme-name.js";

/**
 * Pai → quadro: o tema do app, para o `color-scheme` do documento do autor. O quadro roda com
 * origem opaca e não lê o pai, então o `light-dark()` do CSS do autor seguia o sistema operacional
 * em vez do tema escolhido no app. Sai a cada `KOF_QUADRO_PRONTO`: o documento novo começa no
 * esquema do sistema e só fica certo depois de ouvir o pai.
 */
export interface MensagemTema {
  protocolo: typeof PROTOCOLO_KOF;
  tipo: "KOF_TEMA";
  token: string;
  tema: ThemeName;
}
