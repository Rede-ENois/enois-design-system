import { vidaChefePercentual } from "../../../lib/games/mina.js";
import { useMessages } from "../../../messages/messages-context.js";
import type { MinaSceneProps } from "../../../types/domain/games/mina-scene-props.js";
import { Button } from "../../../ui/button.js";
import { KENNEY_PIXEL_SPRITES } from "../../cosmetics/kenney-pixel-sprites.js";

const SPRITES = KENNEY_PIXEL_SPRITES;

const PAREDES = [
  "rg-stone-wall-a",
  "rg-stone-wall-b",
  "rg-stone-wall-c",
  "rg-stone-wall-d",
] as const;

/**
 * Cena 2D da Mina Infinita: corte da caverna com paredes de pedra, minerador com picareta,
 * rocha de minério clicável, pepitas e o chefe (orc) que bloqueia a descida. As camadas e o
 * brilho mudam com a profundidade; tudo com sprites pixel-art CC0 da Kenney.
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
  const parede = PAREDES[Math.abs(state.profundidade) % PAREDES.length] ?? PAREDES[0];
  const bossPercent = vidaChefePercentual(state);
  const camada = Math.min(
    4,
    Math.max(0, Math.floor((state.profundidade / Math.max(1, state.profundidadeMax)) * 4)),
  );

  return (
    <div
      className={`cena-mina cena-mina--camada-${camada}`}
      data-testid="mina-cena"
      role="group"
      aria-label={copy.sceneLabel(state.profundidade, bossAtivo)}
    >
      <div
        className="cena-mina__visual"
        style={{
          "--mina-parede": `url("${SPRITES[parede]}")`,
          "--mina-piso": `url("${SPRITES["rg-stone-floor-b"]}")`,
        }}
      >
        <div className="cena-mina__topo" aria-hidden="true">
          <img src={SPRITES["rg-torch"]} alt="" className="cena-mina__tocha" draggable={false} />
          <img
            src={SPRITES["rg-earth-mound"]}
            alt=""
            className="cena-mina__rocha-fundo cena-mina__rocha-fundo--a"
            draggable={false}
          />
          <img
            src={SPRITES["rg-rock-warm"]}
            alt=""
            className="cena-mina__rocha-fundo cena-mina__rocha-fundo--b"
            draggable={false}
          />
          <img
            src={SPRITES["rg-silver-pile"]}
            alt=""
            className="cena-mina__pepita cena-mina__pepita--a"
            draggable={false}
          />
          <img
            src={SPRITES["rg-gold-small"]}
            alt=""
            className="cena-mina__pepita cena-mina__pepita--b"
            draggable={false}
          />
        </div>

        <div className="cena-mina__palco">
          <div className="cena-mina__mineiro" data-golpe={gain ? "sim" : "nao"} aria-hidden="true">
            <img
              src={SPRITES["rc-miner"]}
              alt=""
              className="cena-mina__mineiro-sprite"
              draggable={false}
            />
            <img
              src={SPRITES["tt-pickaxe"]}
              alt=""
              className="cena-mina__picareta"
              draggable={false}
            />
          </div>

          <button
            type="button"
            data-testid="mina-minerar"
            onClick={onMine}
            aria-label={copy.mineButton}
            className="cena-mina__rocha"
          >
            <img
              src={SPRITES["rg-rock-warm"]}
              alt=""
              className="cena-mina__rocha-base"
              aria-hidden="true"
              draggable={false}
            />
            <img
              src={SPRITES["rg-gold-pile"]}
              alt=""
              className="cena-mina__rocha-minerio"
              aria-hidden="true"
              draggable={false}
            />
            <span className="cena-mina__rocha-brilho" aria-hidden="true" />

            <span className="cena-mina__rocha-texto">{copy.mineButton}</span>
          </button>

          {gain ? (
            <span key={gain.id} data-testid="mina-ganho" className="cena-mina__ganho">
              {copy.floatingGain(gain.amount)}
            </span>
          ) : null}
        </div>

        <div className="cena-mina__chao" aria-hidden="true" />
      </div>

      {bossAtivo ? (
        <div data-testid="mina-chefe" className="cena-mina__chefe">
          <img
            src={SPRITES["rc-orc-boss"]}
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
