import { Flame, Music, Sparkles, Star } from "lucide-react";

import { heroiSpriteCronicas, inimigoSpriteCronicas } from "../../../lib/games/cronicas-cena.js";
import { nomeInimigo } from "../../../lib/games/cronicas-eventos.js";
import { percentualCronicas } from "../../../lib/games/cronicas.js";
import { cn } from "../../../lib/utils.js";
import { useMessages } from "../../../messages/messages-context.js";
import type { KenneyToonSprite } from "../../../types/domain/cosmetics/kenney-toon-sprite.js";
import type { CronicasCampSceneProps } from "../../../types/domain/games/cronicas-camp-scene-props.js";
import type { CronicasCombatSceneProps } from "../../../types/domain/games/cronicas-combat-scene-props.js";
import type { CronicasZonaId } from "../../../types/domain/games/cronicas-zona-id.js";
import { KENNEY_PLATFORMER_SPRITES } from "../../cosmetics/kenney-platformer-sprites.js";
import { KENNEY_TOON_SPRITES } from "../../cosmetics/kenney-toon-sprites.js";

const SPRITES = KENNEY_TOON_SPRITES;

const DECOR_POR_ZONA: Record<
  CronicasZonaId,
  { arvores: readonly KenneyToonSprite[]; props: readonly KenneyToonSprite[] }
> = {
  clareira: {
    arvores: ["bg-tree-round", "bg-tree-round-dark"],
    props: ["pl-bush", "pl-mushroom-red", "pl-bush"],
  },
  bosque: {
    arvores: ["bg-tree-pine-dark", "bg-tree-pine", "bg-tree-pine-dark"],
    props: ["pl-mushroom-brown", "pl-bush"],
  },
  ruinas: {
    arvores: ["bg-tree-pine-dark", "bg-tree-pine-dark"],
    props: ["pl-rock", "pl-rock"],
  },
  forja: {
    arvores: [],
    props: ["pl-rock", "pl-fireball"],
  },
};

/**
 * Palco 2D do combate das Crônicas: cenário ilustrado da zona (clareira, bosque, ruínas ou forja),
 * herói da classe em Platformer Characters (pose de ataque ao agir) à esquerda e inimigo/chefe
 * do Platformer Art Deluxe à direita,
 * cada um com a barra de vida sobre o sprite. Sprites Kenney CC0.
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
  const decor = DECOR_POR_ZONA[zona];
  const spriteInimigo = SPRITES[inimigoSpriteCronicas(inimigo.id)];

  return (
    <div
      className={cn("cena-cronicas", `cena-cronicas--${zona}`)}
      data-testid="cronicas-cena"
      role="img"
      aria-label={copy.sceneLabel(classeInfo.name, nomeInimigoAtual)}
    >
      <div className="cena-cronicas__fundo" aria-hidden="true">
        {zona === "clareira" || zona === "bosque" ? (
          <>
            <img src={SPRITES["bg-sun"]} alt="" className="cena-cronicas__sol" draggable={false} />
            <img
              src={SPRITES["bg-cloud1"]}
              alt=""
              className="cena-cronicas__nuvem cena-cronicas__nuvem--a"
              draggable={false}
            />
            <img
              src={SPRITES["bg-cloud2"]}
              alt=""
              className="cena-cronicas__nuvem cena-cronicas__nuvem--b"
              draggable={false}
            />
            <span className="cena-cronicas__morro cena-cronicas__morro--a" />
            <span className="cena-cronicas__morro cena-cronicas__morro--b" />
          </>
        ) : null}
        {zona === "ruinas" ? (
          <>
            <img src={SPRITES["bg-moon"]} alt="" className="cena-cronicas__sol" draggable={false} />
            <img
              src={SPRITES["bg-castle"]}
              alt=""
              className="cena-cronicas__castelo"
              draggable={false}
            />
            <span className="cena-cronicas__coluna cena-cronicas__coluna--a" />
            <span className="cena-cronicas__coluna cena-cronicas__coluna--b" />
          </>
        ) : null}
        {zona === "forja" ? (
          <>
            <span className="cena-cronicas__brasa-fundo cena-cronicas__brasa-fundo--a" />
            <span className="cena-cronicas__brasa-fundo cena-cronicas__brasa-fundo--b" />
            <span className="cena-cronicas__bigorna" />
          </>
        ) : null}
        {decor.arvores.map((sprite, indice) => (
          <img
            key={`${sprite}-${indice}`}
            src={SPRITES[sprite]}
            alt=""
            className={`cena-cronicas__arvore cena-cronicas__arvore--${indice + 1}`}
            draggable={false}
          />
        ))}
        {decor.props.map((sprite, indice) => (
          <img
            key={`${sprite}-${indice}`}
            src={SPRITES[sprite]}
            alt=""
            className={`cena-cronicas__prop cena-cronicas__prop--${indice + 1}`}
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
          src={KENNEY_PLATFORMER_SPRITES[heroiSpriteCronicas(classe, atacando)]}
          alt=""
          className="cena-cronicas__sprite cena-cronicas__sprite--heroi"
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

        {chefe ? <span className="cena-cronicas__aura" aria-hidden="true" /> : null}

        <img
          src={spriteInimigo}
          alt=""
          className="cena-cronicas__sprite cena-cronicas__sprite--inimigo"
          aria-hidden="true"
          draggable={false}
        />
      </div>
    </div>
  );
}

/**
 * Cena 2D do acampamento das Crônicas: herói da classe em modelo Toon ao lado da fogueira e da
 * tenda, entre árvores e nuvens, com o chão de grama em clima de entardecer (Kenney CC0).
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
    >
      <div className="cena-cronicas-campo__ceu" aria-hidden="true">
        <img
          src={SPRITES["bg-sun"]}
          alt=""
          className="cena-cronicas-campo__sol"
          draggable={false}
        />
        <img
          src={SPRITES["bg-cloud1"]}
          alt=""
          className="cena-cronicas-campo__nuvem cena-cronicas-campo__nuvem--a"
          draggable={false}
        />
        <img
          src={SPRITES["bg-cloud3"]}
          alt=""
          className="cena-cronicas-campo__nuvem cena-cronicas-campo__nuvem--b"
          draggable={false}
        />
      </div>

      <div className="cena-cronicas-campo__chao" aria-hidden="true">
        <img
          src={SPRITES["pl-bush"]}
          alt=""
          className="cena-cronicas-campo__arbusto cena-cronicas-campo__arbusto--a"
          draggable={false}
        />
        <img
          src={SPRITES["pl-mushroom-brown"]}
          alt=""
          className="cena-cronicas-campo__cogumelo"
          draggable={false}
        />
      </div>

      <img
        src={SPRITES["bg-tree-round"]}
        alt=""
        aria-hidden="true"
        className="cena-cronicas-campo__arvore cena-cronicas-campo__arvore--a"
        draggable={false}
      />
      <img
        src={SPRITES["bg-tree-pine-dark"]}
        alt=""
        aria-hidden="true"
        className="cena-cronicas-campo__arvore cena-cronicas-campo__arvore--b"
        draggable={false}
      />
      <img
        src={SPRITES["bg-tree-autumn"]}
        alt=""
        aria-hidden="true"
        className="cena-cronicas-campo__arvore cena-cronicas-campo__arvore--c"
        draggable={false}
      />
      <span className="cena-cronicas-campo__tenda" aria-hidden="true" />
      <span className="cena-cronicas-campo__brasa" aria-hidden="true" />

      <span className="cena-cronicas-campo__fogueira" aria-hidden="true">
        <Flame className="cena-cronicas-campo__chama" />
        <span className="cena-cronicas-campo__lenha" />
      </span>

      <img
        src={KENNEY_PLATFORMER_SPRITES[heroiSpriteCronicas(classe, false)]}
        alt=""
        aria-hidden="true"
        className="cena-cronicas-campo__heroi"
        draggable={false}
      />

      <span className="cena-cronicas-campo__nota" aria-hidden="true">
        <Music className="h-4 w-4" />
      </span>

      <span className="cena-cronicas-campo__estrela" aria-hidden="true">
        <Star className="h-3.5 w-3.5" />
      </span>

      <span className="cena-cronicas-campo__brilho" aria-hidden="true">
        <Sparkles className="h-4 w-4" />
      </span>
    </div>
  );
}
