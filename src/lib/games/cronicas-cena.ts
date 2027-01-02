import type { KenneyPlatformerSprite } from "../../types/domain/cosmetics/kenney-platformer-sprite.js";
import type { KenneyToonSprite } from "../../types/domain/cosmetics/kenney-toon-sprite.js";
import type { CronicasClasseId } from "../../types/domain/games/cronicas-classe-id.js";
import type { CronicasInimigoId } from "../../types/domain/games/cronicas-inimigo-id.js";

/** Sprites dos heróis de cada classe: pose parada e pose de ataque (Kenney Platformer Characters, CC0). */
export const CRONICAS_HEROI_SPRITES: Record<
  CronicasClasseId,
  { idle: KenneyPlatformerSprite; ataque: KenneyPlatformerSprite }
> = {
  guerreiro: { idle: "pc-soldier-idle", ataque: "pc-soldier-action" },
  arcanista: { idle: "pc-female-idle", ataque: "pc-female-action" },
  ladino: { idle: "pc-adventurer-idle", ataque: "pc-adventurer-action" },
};

/** Um sprite próprio por inimigo/chefe nas quatro zonas (Kenney Platformer Art Deluxe, CC0). */
export const CRONICAS_INIMIGO_SPRITES: Record<CronicasInimigoId, KenneyToonSprite> = {
  slime_verde: "pl-slime-green",
  javali_bravo: "pl-poker-mad",
  guardiao_clareira: "pl-frog",
  lobo_cinzento: "pl-mouse",
  aranha_teia: "pl-spider",
  loba_alfa: "pl-bat",
  esqueleto_guardiao: "pl-barnacle",
  espectro_faminto: "pl-ghost",
  golem_escoria: "pl-spinner",
  constructo_falho: "pl-slime-block",
  demonio_brasa: "pl-ladybug",
  senhor_forja: "pl-snake-lava",
};

export function heroiSpriteCronicas(
  classe: CronicasClasseId | null,
  atacando = false,
): KenneyPlatformerSprite {
  const sprites = CRONICAS_HEROI_SPRITES[classe ?? "guerreiro"];
  return atacando ? sprites.ataque : sprites.idle;
}

export function inimigoSpriteCronicas(inimigo: CronicasInimigoId): KenneyToonSprite {
  return CRONICAS_INIMIGO_SPRITES[inimigo];
}
