import { describe, expect, it } from "vitest";

import {
  CRONICAS_HEROI_SPRITES,
  CRONICAS_INIMIGO_SPRITES,
  heroiSpriteCronicas,
  inimigoSpriteCronicas,
} from "./cronicas-cena.js";

describe("sprites das Crônicas de Énóis", () => {
  it("dá poses próprias de Platformer Characters para cada classe", () => {
    const herois = Object.values(CRONICAS_HEROI_SPRITES);
    expect(herois).toHaveLength(3);
    expect(new Set(herois.flatMap((sprite) => [sprite.idle, sprite.ataque])).size).toBe(6);
    for (const sprite of herois) {
      expect(sprite.idle.startsWith("pc-")).toBe(true);
      expect(sprite.ataque.startsWith("pc-")).toBe(true);
      expect(sprite.idle).not.toBe(sprite.ataque);
    }
    expect(heroiSpriteCronicas("guerreiro")).toBe("pc-soldier-idle");
    expect(heroiSpriteCronicas("guerreiro", true)).toBe("pc-soldier-action");
    expect(heroiSpriteCronicas("arcanista")).toBe("pc-female-idle");
    expect(heroiSpriteCronicas("ladino", true)).toBe("pc-adventurer-action");
    expect(heroiSpriteCronicas(null)).toBe("pc-soldier-idle");
  });

  it("usa um sprite único de Platformer Art Deluxe para cada um dos 12 inimigos e chefes", () => {
    const sprites = Object.values(CRONICAS_INIMIGO_SPRITES);
    expect(sprites).toHaveLength(12);
    expect(new Set(sprites).size).toBe(12);
    for (const sprite of sprites) expect(sprite.startsWith("pl-")).toBe(true);
    expect(inimigoSpriteCronicas("guardiao_clareira")).toBe("pl-frog");
    expect(inimigoSpriteCronicas("loba_alfa")).toBe("pl-bat");
  });
});
