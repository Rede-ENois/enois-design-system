import type { KenneyToonSprite } from "../../types/domain/cosmetics/kenney-toon-sprite.js";
import type { CronicasClasseId } from "../../types/domain/games/cronicas-classe-id.js";
import type { CronicasInimigoId } from "../../types/domain/games/cronicas-inimigo-id.js";

/** Sprites dos heróis de cada classe: pose parada e pose de ataque (Kenney Toon Characters, CC0). */
export const CRONICAS_HEROI_SPRITES: Record<
  CronicasClasseId,
  { idle: KenneyToonSprite; ataque: KenneyToonSprite }
> = {
  guerreiro: { idle: "tc-male-adventurer-idle", ataque: "tc-male-adventurer-attack0" },
  arcanista: { idle: "tc-female-adventurer-idle", ataque: "tc-female-adventurer-attack0" },
  ladino: { idle: "tc-male-person-idle", ataque: "tc-male-person-attack0" },
};

/** Sprite de cada inimigo e chefe das Crônicas nas quatro zonas (Kenney Platformer Art, CC0). */
export const CRONICAS_INIMIGO_SPRITES: Record<CronicasInimigoId, KenneyToonSprite> = {
  slime_verde: "pl-slime-green",
  javali_bravo: "pl-poker-mad",
  guardiao_clareira: "pl-slime-green",
  lobo_cinzento: "pl-mouse",
  aranha_teia: "pl-spider",
  loba_alfa: "pl-mouse",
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
): KenneyToonSprite {
  const sprites = CRONICAS_HEROI_SPRITES[classe ?? "guerreiro"];
  return atacando ? sprites.ataque : sprites.idle;
}

export function inimigoSpriteCronicas(inimigo: CronicasInimigoId): KenneyToonSprite {
  return CRONICAS_INIMIGO_SPRITES[inimigo];
}
