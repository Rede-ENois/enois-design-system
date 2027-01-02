import { Flame, Pickaxe } from "lucide-react";

import { vidaChefePercentual } from "../../../lib/games/mina.js";
import { cn } from "../../../lib/utils.js";
import { useMessages } from "../../../messages/messages-context.js";
import type { MinaSceneProps } from "../../../types/domain/games/mina-scene-props.js";
import { Button } from "../../../ui/button.js";
import { KENNEY_TOON_SPRITES } from "../../cosmetics/kenney-toon-sprites.js";

const SPRITES = KENNEY_TOON_SPRITES;

/**
 * Cena 2D ilustrada da Mina Infinita: caverna em camadas com estalactites, gemas, trilho e
 * carrinho, minerador em modelo Toon que dá a picada ao clicar, rocha de minério com gemas e
 * brilho e o chefe (robô) com barra de dureza. As cores e a luz mudam com a profundidade;
 * sprites Kenney CC0 (Toon Characters, Platformer Art e Background Elements).
 */
export function MinaScene({
  state,
  bossAtivo,
  pendingAction,
  gain,
  onMine,
  onHitBoss,
}: MinaSceneProps) {
  const copy = useMessages().mina;
  const bossPercent = vidaChefePercentual(state);
  const camada = Math.min(
    4,
    Math.max(0, Math.floor((state.profundidade / Math.max(1, state.profundidadeMax)) * 4)),
  );

  return (
    <div
      className={cn("cena-mina", `cena-mina--camada-${camada}`)}
      data-testid="mina-cena"
      role="group"
      aria-label={copy.sceneLabel(state.profundidade, bossAtivo)}
    >
      <div className="cena-mina__visual">
        <div className="cena-mina__fundo" aria-hidden="true">
          <span className="cena-mina__brilho cena-mina__brilho--a" />
          <span className="cena-mina__brilho cena-mina__brilho--b" />
          <span className="cena-mina__estalactite cena-mina__estalactite--1" />
          <span className="cena-mina__estalactite cena-mina__estalactite--2" />
          <span className="cena-mina__estalactite cena-mina__estalactite--3" />
          <span className="cena-mina__estalactite cena-mina__estalactite--4" />
          <img
            src={SPRITES["pl-gem-blue"]}
            alt=""
            className="cena-mina__gema-fundo cena-mina__gema-fundo--a"
            draggable={false}
          />
          <img
            src={SPRITES["pl-gem-green"]}
            alt=""
            className="cena-mina__gema-fundo cena-mina__gema-fundo--b"
            draggable={false}
          />
          <img
            src={SPRITES["pl-gem-red"]}
            alt=""
            className="cena-mina__gema-fundo cena-mina__gema-fundo--c"
            draggable={false}
          />
          <img src={SPRITES["pl-bat"]} alt="" className="cena-mina__morcego" draggable={false} />

          <span className="cena-mina__tocha">
            <span className="cena-mina__chama" />
            <Flame className="cena-mina__chama-icone" aria-hidden="true" />
          </span>

          <span className="cena-mina__trilho" />

          <span className="cena-mina__carrinho">
            <img src={SPRITES["pl-coin-gold"]} alt="" draggable={false} />
          </span>
        </div>

        <div className="cena-mina__palco">
          <div className="cena-mina__mineiro" data-golpe={gain ? "sim" : "nao"} aria-hidden="true">
            <img
              src={SPRITES["tc-male-adventurer-idle"]}
              alt=""
              className="cena-mina__mineiro-idle"
              draggable={false}
            />
            <img
              src={SPRITES["tc-male-adventurer-attack0"]}
              alt=""
              className="cena-mina__mineiro-golpe"
              draggable={false}
            />
            <Pickaxe className="cena-mina__picareta" aria-hidden="true" />
          </div>

          <button
            type="button"
            data-testid="mina-minerar"
            onClick={onMine}
            aria-label={copy.mineButton}
            className="cena-mina__rocha"
          >
            <span className="cena-mina__rocha-corpo" aria-hidden="true">
              <span className="cena-mina__rocha-rachadura cena-mina__rocha-rachadura--a" />
              <span className="cena-mina__rocha-rachadura cena-mina__rocha-rachadura--b" />
              <img
                src={SPRITES["pl-gem-yellow"]}
                alt=""
                className="cena-mina__rocha-gema cena-mina__rocha-gema--a"
                draggable={false}
              />
              <img
                src={SPRITES["pl-gem-yellow"]}
                alt=""
                className="cena-mina__rocha-gema cena-mina__rocha-gema--b"
                draggable={false}
              />
              <img
                src={SPRITES["pl-gem-blue"]}
                alt=""
                className="cena-mina__rocha-gema cena-mina__rocha-gema--c"
                draggable={false}
              />
              <img
                src={SPRITES["pl-coin-gold"]}
                alt=""
                className="cena-mina__rocha-moeda"
                draggable={false}
              />
            </span>

            <span className="cena-mina__rocha-brilho" aria-hidden="true" />
            {gain ? (
              <span key={gain.id} className="cena-mina__faiscas" aria-hidden="true">
                <span className="cena-mina__faisca cena-mina__faisca--1" />
                <span className="cena-mina__faisca cena-mina__faisca--2" />
                <span className="cena-mina__faisca cena-mina__faisca--3" />
                <span className="cena-mina__faisca cena-mina__faisca--4" />
              </span>
            ) : null}
            <span className="cena-mina__rocha-texto">{copy.mineButton}</span>
          </button>

          {gain ? (
            <span key={gain.id} data-testid="mina-ganho" className="cena-mina__ganho">
              {copy.floatingGain(gain.amount)}
            </span>
          ) : null}
        </div>

        <div className="cena-mina__chao" aria-hidden="true">
          <span className="cena-mina__pedra cena-mina__pedra--a" />
          <span className="cena-mina__pedra cena-mina__pedra--b" />
          <span className="cena-mina__pedra cena-mina__pedra--c" />
        </div>
      </div>

      {bossAtivo ? (
        <div data-testid="mina-chefe" className="cena-mina__chefe">
          <span className="cena-mina__chefe-aura" aria-hidden="true" />
          <img
            src={SPRITES["tc-robot-attack0"]}
            alt=""
            className="cena-mina__chefe-sprite"
            aria-hidden="true"
            draggable={false}
          />

          <div className="cena-mina__chefe-info">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-rose-800 dark:text-rose-200">
                {copy.bossTitle(state.profundidade + 1)}
              </h3>

              <span className="text-xs font-semibold text-rose-700 dark:text-rose-300">
                {copy.bossHp(state.chefeHp, state.chefeMaxHp)}
              </span>
            </div>

            <div
              role="progressbar"
              aria-label={copy.bossProgressLabel(state.profundidade + 1)}
              aria-valuemin={0}
              aria-valuemax={state.chefeMaxHp}
              aria-valuenow={state.chefeHp}
              className="mt-2 h-2 w-full overflow-hidden rounded-full bg-rose-950/20"
            >
              <div
                className="h-full w-[var(--mina-boss)] rounded-full bg-rose-500 motion-safe:transition-[width] motion-safe:duration-300"
                style={{ "--mina-boss": `${bossPercent}%` }}
              />
            </div>

            <p className="mt-1.5 text-xs text-text-subtle">{copy.bossHint}</p>

            <Button
              type="button"
              variant="destructive"
              size="sm"
              className="mt-2 w-full"
              data-testid="mina-golpear"
              disabled={pendingAction !== null && pendingAction !== "golpear"}
              onClick={onHitBoss}
            >
              {pendingAction === "golpear" ? copy.bossHitting : copy.bossHitButton}
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
