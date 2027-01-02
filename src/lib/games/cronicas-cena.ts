import type { KenneyPixelSprite } from "../../types/domain/cosmetics/kenney-pixel-sprite.js";
import type { CronicasClasseId } from "../../types/domain/games/cronicas-classe-id.js";
import type { CronicasInimigoId } from "../../types/domain/games/cronicas-inimigo-id.js";

/** Retrato 2D de cada classe das Crônicas (sprites pixel-art da Kenney, CC0). */
export const CRONICAS_HEROI_SPRITES: Record<CronicasClasseId, KenneyPixelSprite> = {
  guerreiro: "mr-hero-warrior",
  arcanista: "mr-hero-mage",
  ladino: "mr-hero-rogue",
};

/** Sprite de cada inimigo e chefe das Crônicas nas quatro zonas. */
export const CRONICAS_INIMIGO_SPRITES: Record<CronicasInimigoId, KenneyPixelSprite> = {
  slime_verde: "mr-slime",
  javali_bravo: "mr-boar",
  guardiao_clareira: "mr-orc",
  lobo_cinzento: "mr-wolf",
  aranha_teia: "mr-spider",
  loba_alfa: "mr-wolf",
  esqueleto_guardiao: "mr-statue",
  espectro_faminto: "mr-ghost",
  golem_escoria: "mr-fiend",
  constructo_falho: "mr-golem",
  demonio_brasa: "mr-demon",
  senhor_forja: "mr-demon",
};

export function heroiSpriteCronicas(classe: CronicasClasseId | null): KenneyPixelSprite {
  return CRONICAS_HEROI_SPRITES[classe ?? "guerreiro"];
}

export function inimigoSpriteCronicas(inimigo: CronicasInimigoId): KenneyPixelSprite {
  return CRONICAS_INIMIGO_SPRITES[inimigo];
}
