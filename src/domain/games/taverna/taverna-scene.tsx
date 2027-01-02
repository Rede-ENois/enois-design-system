import { useMessages } from "../../../messages/messages-context.js";
import type { TavernaMelhoriaId } from "../../../types/domain/games/taverna-melhoria-id.js";
import type { TavernaSceneProps } from "../../../types/domain/games/taverna-scene-props.js";
import { KENNEY_PIXEL_SPRITES } from "../../cosmetics/kenney-pixel-sprites.js";

const SPRITES = KENNEY_PIXEL_SPRITES;

const MESAS = ["rg-table-plain", "rg-table-feast", "rg-table-food", "rg-table-cheese"] as const;
const CLIENTES = ["rc-patron-a", "rc-patron-b", "rc-rogue"] as const;

function nivelDa(melhorias: TavernaSceneProps["melhorias"], id: TavernaMelhoriaId): number {
  return melhorias.find((melhoria) => melhoria.id === id)?.nivel ?? 1;
}

function contratado(funcionarios: TavernaSceneProps["funcionarios"], id: string): boolean {
  return funcionarios.some((funcionario) => funcionario.id === id && funcionario.contratado);
}

/**
 * Cena 2D da Taverna Idle: interior em corte com parede e piso de madeira, lareira acesa,
 * balcão com o taverneiro, mesas com clientes, barris da adega e a equipe contratada
 * (cozinheira e bardo). Mesas, lareira, barris e personagens aparecem conforme as melhorias
 * e contratações; sprites pixel-art CC0 da Kenney.
 */
export function TavernaScene({ melhorias, funcionarios, reputacao }: TavernaSceneProps) {
  const copy = useMessages().taverna;
  const mesas = nivelDa(melhorias, "mesas");
  const cozinha = nivelDa(melhorias, "cozinha");
  const adega = nivelDa(melhorias, "adega");
  const temCriado = contratado(funcionarios, "criado");
  const temCozinheira = contratado(funcionarios, "cozinheira");
  const temBardo = contratado(funcionarios, "bardo");
  const mesasVisiveis = Math.min(3, 1 + Math.floor(mesas / 5));
  const barrisVisiveis = Math.min(4, 1 + Math.floor(adega / 4));
  const clientesVisiveis = Math.min(4, mesasVisiveis + (reputacao >= 20 ? 1 : 0));
  const lareiraGrande = cozinha >= 3;

  return (
    <div
      className="cena-taverna"
      data-testid="taverna-cena"
      role="img"
      aria-label={copy.sceneLabel}
      style={{
        "--cena-parede": `url("${SPRITES["rg-wood-wall-b"]}")`,
        "--cena-piso": `url("${SPRITES["rg-wood-floor-b"]}")`,
      }}
    >
      <div className="cena-taverna__parede" aria-hidden="true">
        <img
          src={SPRITES["tt-wood-window"]}
          alt=""
          className="cena-taverna__janela"
          draggable={false}
        />
        <img
          src={SPRITES[lareiraGrande ? "rg-fireplace" : "rg-fireplace-small"]}
          alt=""
          className="cena-taverna__lareira"
          draggable={false}
        />
        <span className="cena-taverna__brasa" />
        <img
          src={SPRITES["rg-chandelier"]}
          alt=""
          className="cena-taverna__lustre"
          draggable={false}
        />
        <img src={SPRITES["rg-torch"]} alt="" className="cena-taverna__tocha" draggable={false} />
        <img
          src={SPRITES[cozinha >= 2 ? "rg-bookshelf-b" : "rg-bookshelf-a"]}
          alt=""
          className="cena-taverna__estante"
          draggable={false}
        />
        <img src={SPRITES["rg-plant"]} alt="" className="cena-taverna__planta" draggable={false} />
        <span className="cena-taverna__fumaca cena-taverna__fumaca--a" />
        <span className="cena-taverna__fumaca cena-taverna__fumaca--b" />
      </div>

      <div className="cena-taverna__sala" aria-hidden="true">
        {temCozinheira ? (
          <img
            src={SPRITES["rc-cook"]}
            alt=""
            className="cena-taverna__pessoa cena-taverna__pessoa--cozinheira"
            data-testid="taverna-cena-cozinheira"
            draggable={false}
          />
        ) : null}

        {temBardo ? (
          <span className="cena-taverna__bardo" data-testid="taverna-cena-bardo">
            <img
              src={SPRITES["rc-bard"]}
              alt=""
              className="cena-taverna__pessoa cena-taverna__pessoa--bardo"
              draggable={false}
            />
            <img
              src={SPRITES["mr-sparkle"]}
              alt=""
              className="cena-taverna__nota"
              draggable={false}
            />
          </span>
        ) : null}

        {temCriado ? (
          <img
            src={SPRITES["rc-patron-a"]}
            alt=""
            className="cena-taverna__pessoa cena-taverna__pessoa--criado"
            data-testid="taverna-cena-criado"
            draggable={false}
          />
        ) : null}

        <div className="cena-taverna__balcao" data-testid="taverna-cena-balcao">
          <img
            src={SPRITES["rc-keeper"]}
            alt=""
            className="cena-taverna__pessoa cena-taverna__pessoa--keeper"
            draggable={false}
          />
          <img
            src={SPRITES["rg-counter-b"]}
            alt=""
            className="cena-taverna__balcao-sprite"
            draggable={false}
          />
          <img
            src={SPRITES["rg-table-bottle"]}
            alt=""
            className="cena-taverna__caneca"
            draggable={false}
          />
        </div>

        {Array.from({ length: mesasVisiveis }, (_, indice) => (
          <span
            key={indice}
            className={`cena-taverna__mesa cena-taverna__mesa--${indice + 1}`}
            data-testid={`taverna-cena-mesa-${indice + 1}`}
          >
            {indice < clientesVisiveis ? (
              <img
                src={SPRITES[CLIENTES[indice % CLIENTES.length] ?? CLIENTES[0]]}
                alt=""
                className={`cena-taverna__cliente cena-taverna__cliente--${indice + 1}`}
                draggable={false}
              />
            ) : null}

            <img
              src={SPRITES[MESAS[indice % MESAS.length] ?? MESAS[0]]}
              alt=""
              className="cena-taverna__mesa-sprite"
              draggable={false}
            />
          </span>
        ))}

        {Array.from({ length: barrisVisiveis }, (_, indice) => (
          <img
            key={indice}
            src={SPRITES["tt-barrel"]}
            alt=""
            className={`cena-taverna__barril cena-taverna__barril--${indice + 1}`}
            data-testid={`taverna-cena-barril-${indice + 1}`}
            draggable={false}
          />
        ))}
      </div>

      <div className="cena-taverna__chao" aria-hidden="true" />
    </div>
  );
}
