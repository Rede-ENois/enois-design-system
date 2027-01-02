import { heroiSpriteCronicas, inimigoSpriteCronicas } from "../../../lib/games/cronicas-cena.js";
import { nomeInimigo } from "../../../lib/games/cronicas-eventos.js";
import { percentualCronicas } from "../../../lib/games/cronicas.js";
import { cn } from "../../../lib/utils.js";
import { useMessages } from "../../../messages/messages-context.js";
import type { KenneyPixelSprite } from "../../../types/domain/cosmetics/kenney-pixel-sprite.js";
import type { CronicasCampSceneProps } from "../../../types/domain/games/cronicas-camp-scene-props.js";
import type { CronicasCombatSceneProps } from "../../../types/domain/games/cronicas-combat-scene-props.js";
import type { CronicasZonaId } from "../../../types/domain/games/cronicas-zona-id.js";
import { KENNEY_PIXEL_SPRITES } from "../../cosmetics/kenney-pixel-sprites.js";

const SPRITES = KENNEY_PIXEL_SPRITES;

const PISO_POR_ZONA: Record<CronicasZonaId, KenneyPixelSprite> = {
  clareira: "rg-grass-a",
  bosque: "rg-grass-b",
  ruinas: "rg-stone-floor-b",
  forja: "rg-dirt-a",
};

const CENARIO_POR_ZONA: Record<CronicasZonaId, readonly KenneyPixelSprite[]> = {
  clareira: ["mr-tree-a", "mr-tree-pine"],
  bosque: ["mr-tree-b", "mr-tree-a", "mr-tree-pine"],
  ruinas: ["mr-tomb", "rg-stone-wall-c", "mr-fort"],
  forja: ["rg-rock-warm", "mr-fire", "rg-gold-small"],
};

/**
 * Palco 2D do combate das Crônicas: cenário da zona (clareira, bosque, ruínas ou forja), herói
 * da classe escolhida à esquerda e inimigo/chefe à direita, cada um com a barra de vida sobre o
 * sprite. O herói avança ao atacar ou usar habilidade. Sprites pixel-art CC0 da Kenney.
 */
export function CronicasCombatScene({
  zona,
  classe,
  inimigo,
  chefe,
  heroiHp,
  heroiHpMax,
  pendingAction,
}: CronicasCombatSceneProps) {
  const copy = useMessages().cronicas;
  const nomeInimigoAtual = nomeInimigo(copy, inimigo.id);
  const heroiPct = percentualCronicas(heroiHp, heroiHpMax);
  const inimigoPct = percentualCronicas(inimigo.hp, inimigo.hpMax);
  const atacando = pendingAction === "acao:atacar" || pendingAction === "acao:habilidade";
  const classeInfo = copy.classes[classe ?? "guerreiro"];
  const decoracao = CENARIO_POR_ZONA[zona];

  return (
    <div
      className={cn("cena-cronicas", `cena-cronicas--${zona}`)}
      data-testid="cronicas-cena"
      role="img"
      aria-label={copy.sceneLabel(classeInfo.name, nomeInimigoAtual)}
      style={{
        "--cena-piso": `url("${SPRITES[PISO_POR_ZONA[zona]]}")`,
      }}
    >
      <div className="cena-cronicas__fundo" aria-hidden="true">
        {decoracao.map((sprite, indice) => (
          <img
            key={`${sprite}-${indice}`}
            src={SPRITES[sprite]}
            alt=""
            className={`cena-cronicas__decor cena-cronicas__decor--${indice + 1}`}
            draggable={false}
          />
        ))}
      </div>

      <div className="cena-cronicas__chao" aria-hidden="true" />

      <div
        className={cn(
          "cena-cronicas__lutador cena-cronicas__heroi",
          atacando && "cena-cronicas__heroi--atacando",
        )}
      >
        <div className="cena-cronicas__vida" aria-hidden="true">
          <span style={{ "--cena-vida": `${heroiPct}%` }} />
        </div>

        <img
          src={SPRITES[heroiSpriteCronicas(classe)]}
          alt=""
          className="cena-cronicas__sprite"
          aria-hidden="true"
          draggable={false}
        />
      </div>

      <div
        className={cn(
          "cena-cronicas__lutador cena-cronicas__inimigo",
          chefe && "cena-cronicas__inimigo--chefe",
        )}
      >
        <div className="cena-cronicas__vida cena-cronicas__vida--inimigo" aria-hidden="true">
          <span style={{ "--cena-vida": `${inimigoPct}%` }} />
        </div>

        <img
          src={SPRITES[inimigoSpriteCronicas(inimigo.id)]}
          alt=""
          className="cena-cronicas__sprite cena-cronicas__sprite--inimigo"
          aria-hidden="true"
          draggable={false}
        />

        {chefe ? <span className="cena-cronicas__aura" aria-hidden="true" /> : null}
      </div>
    </div>
  );
}

/**
 * Cena 2D do acampamento das Crônicas: herói da classe ao lado da fogueira, entre árvores,
 * com o chão de grama em pixel-art (Kenney CC0).
 */
export function CronicasCampScene({ classe, nivel }: CronicasCampSceneProps) {
  const copy = useMessages().cronicas;
  const nome = copy.classes[classe ?? "guerreiro"].name;

  return (
    <div
      className="cena-cronicas-campo"
      data-testid="cronicas-cenario"
      role="img"
      aria-label={copy.campSceneLabel(nome, nivel)}
      style={{ "--cena-piso": `url("${SPRITES["rg-grass-c"]}")` }}
    >
      <img
        src={SPRITES["mr-tree-b"]}
        alt=""
        aria-hidden="true"
        className="cena-cronicas-campo__arvore cena-cronicas-campo__arvore--a"
        draggable={false}
      />
      <img
        src={SPRITES["mr-tree-pine"]}
        alt=""
        aria-hidden="true"
        className="cena-cronicas-campo__arvore cena-cronicas-campo__arvore--b"
        draggable={false}
      />
      <img
        src={SPRITES["rg-campfire"]}
        alt=""
        aria-hidden="true"
        className="cena-cronicas-campo__fogueira"
        draggable={false}
      />
      <span className="cena-cronicas-campo__brasa" aria-hidden="true" />
      <img
        src={SPRITES[heroiSpriteCronicas(classe)]}
        alt=""
        aria-hidden="true"
        className="cena-cronicas-campo__heroi"
        draggable={false}
      />
      <span className="cena-cronicas-campo__chao" aria-hidden="true" />
    </div>
  );
}
