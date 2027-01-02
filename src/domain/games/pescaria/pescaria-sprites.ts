import type { KenneyPescariaSprite } from "../../../types/domain/cosmetics/kenney-pescaria-sprite.js";
import type { PescariaPeixeId } from "../../../types/domain/games/pescaria-peixe-id.js";

/** Sprite do Fish Pack (Kenney, CC0) que representa cada espécie do livro. */
export const PESCARIA_PEIXE_SPRITE = {
  lambari_prateado: "fish-grey",
  traira_pintada: "fish-brown",
  tilapia_do_lago: "fish-green",
  pirarucu_dourado: "fish-red",
  pacu_do_rio: "fish-pink",
  pintado: "fish-grey-long-a",
  dourado_do_rio: "fish-orange",
  surubim_lendario: "fish-grey-long-b",
  robalo_prateado: "fish-grey",
  badejo: "fish-brown",
  garoupa_azul: "fish-blue",
  peixe_espada: "fish-grey-long-b",
} satisfies Record<PescariaPeixeId, KenneyPescariaSprite>;
