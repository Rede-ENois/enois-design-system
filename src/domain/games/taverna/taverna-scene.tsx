import { Beer, CookingPot, Music, Sparkles } from "lucide-react";

import { useMessages } from "../../../messages/messages-context.js";
import type { TavernaMelhoriaId } from "../../../types/domain/games/taverna-melhoria-id.js";
import type { TavernaSceneProps } from "../../../types/domain/games/taverna-scene-props.js";
import { KENNEY_MODULAR_SPRITES } from "../../cosmetics/kenney-modular-sprites.js";
import { KENNEY_TOON_SPRITES } from "../../cosmetics/kenney-toon-sprites.js";

const SPRITES = KENNEY_TOON_SPRITES;
const PERSONAGENS = KENNEY_MODULAR_SPRITES;

const CLIENTES = ["mod-patron-1", "mod-patron-2", "mod-patron-3"] as const;

const BANDEIRINHAS = 12;

function nivelDa(melhorias: TavernaSceneProps["melhorias"], id: TavernaMelhoriaId): number {
  return melhorias.find((melhoria) => melhoria.id === id)?.nivel ?? 1;
}

function contratado(funcionarios: TavernaSceneProps["funcionarios"], id: string): boolean {
  return funcionarios.some((funcionario) => funcionario.id === id && funcionario.contratado);
}

/**
 * Cena 2D ilustrada da Taverna Idle: salão de madeira com janela, lareira acesa, lustre, prateleira
 * de garrafas e bandeirinhas; balcão com o taverneiro, mesas com clientes, barris da adega e a
 * equipe contratada (cozinheira, bardo e criado). Todo o elenco vem do pacote Modular Characters
 * da Kenney (CC0), com um personagem próprio por papel; o cenário usa Background Elements.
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
    >
      <div className="cena-taverna__parede" aria-hidden="true">
        <span className="cena-taverna__bandeirinhas">
          {Array.from({ length: BANDEIRINHAS }, (_, indice) => (
            <span
              key={indice}
              className={`cena-taverna__bandeira cena-taverna__bandeira--${(indice % 4) + 1}`}
            />
          ))}
        </span>

        <span className="cena-taverna__janela">
          <img
            src={SPRITES["bg-cloud2"]}
            alt=""
            className="cena-taverna__janela-nuvem"
            draggable={false}
          />
          <img
            src={SPRITES["bg-tree-round"]}
            alt=""
            className="cena-taverna__janela-arvore"
            draggable={false}
          />
          <span className="cena-taverna__janela-cortina cena-taverna__janela-cortina--a" />
          <span className="cena-taverna__janela-cortina cena-taverna__janela-cortina--b" />
        </span>

        <span className="cena-taverna__prateleira">
          <span className="cena-taverna__garrafa cena-taverna__garrafa--1" />
          <span className="cena-taverna__garrafa cena-taverna__garrafa--2" />
          <span className="cena-taverna__garrafa cena-taverna__garrafa--3" />
          <span className="cena-taverna__garrafa cena-taverna__garrafa--4" />
          <span className="cena-taverna__garrafa cena-taverna__garrafa--5" />
        </span>

        <span
          className={`cena-taverna__lareira ${
            lareiraGrande ? "cena-taverna__lareira--grande" : "cena-taverna__lareira--pequena"
          }`}
        >
          <span className="cena-taverna__lareira-arco" />

          <span className="cena-taverna__lareira-boca">
            <span className="cena-taverna__chama cena-taverna__chama--a" />
            <span className="cena-taverna__chama cena-taverna__chama--b" />
            <span className="cena-taverna__chama cena-taverna__chama--c" />
            <span className="cena-taverna__lenha" />
          </span>

          <span className="cena-taverna__fumaca cena-taverna__fumaca--a" />
          <span className="cena-taverna__fumaca cena-taverna__fumaca--b" />
        </span>

        <span className="cena-taverna__lustre">
          <span className="cena-taverna__lustre-corrente" />

          <span className="cena-taverna__lustre-lampadas">
            <span className="cena-taverna__lampada" />
            <span className="cena-taverna__lampada" />
            <span className="cena-taverna__lampada" />
          </span>

          <span className="cena-taverna__lustre-brilho" />
        </span>
      </div>

      <div className="cena-taverna__sala" aria-hidden="true">
        {temCozinheira ? (
          <span className="cena-taverna__cozinheira" data-testid="taverna-cena-cozinheira">
            <img src={PERSONAGENS["mod-cook"]} alt="" draggable={false} />

            <span className="cena-taverna__panela">
              <CookingPot className="h-5 w-5" />
            </span>
          </span>
        ) : null}

        {temBardo ? (
          <span className="cena-taverna__bardo" data-testid="taverna-cena-bardo">
            <img src={PERSONAGENS["mod-bard"]} alt="" draggable={false} />

            <span className="cena-taverna__nota cena-taverna__nota--a">
              <Music className="h-4 w-4" />
            </span>

            <span className="cena-taverna__nota cena-taverna__nota--b">
              <Music className="h-3 w-3" />
            </span>

            <span className="cena-taverna__nota cena-taverna__nota--c">
              <Sparkles className="h-3.5 w-3.5" />
            </span>
          </span>
        ) : null}

        {temCriado ? (
          <span className="cena-taverna__criado" data-testid="taverna-cena-criado">
            <img src={PERSONAGENS["mod-waiter"]} alt="" draggable={false} />

            <span className="cena-taverna__bandeja">
              <Beer className="h-4 w-4" />
            </span>
          </span>
        ) : null}

        <div className="cena-taverna__balcao" data-testid="taverna-cena-balcao">
          <img
            src={PERSONAGENS["mod-keeper"]}
            alt=""
            className="cena-taverna__keeper"
            draggable={false}
          />

          <span className="cena-taverna__balcao-frente">
            <span className="cena-taverna__balcao-topo" />

            <span className="cena-taverna__caneca">
              <Beer className="h-5 w-5" />
            </span>

            <span className="cena-taverna__caneca cena-taverna__caneca--b">
              <Beer className="h-4 w-4" />
            </span>
          </span>
        </div>

        {Array.from({ length: mesasVisiveis }, (_, indice) => (
          <span
            key={indice}
            className={`cena-taverna__mesa cena-taverna__mesa--${indice + 1}`}
            data-testid={`taverna-cena-mesa-${indice + 1}`}
          >
            {indice < clientesVisiveis ? (
              <img
                src={PERSONAGENS[CLIENTES[indice % CLIENTES.length] ?? CLIENTES[0]]}
                alt=""
                className={`cena-taverna__cliente cena-taverna__cliente--${indice + 1}`}
                draggable={false}
              />
            ) : null}
            <span className="cena-taverna__mesa-tampo">
              <span className="cena-taverna__prato" />

              <span className="cena-taverna__mesa-caneca">
                <Beer className="h-4 w-4" />
              </span>
            </span>

            <span className="cena-taverna__mesa-pe" />
          </span>
        ))}

        {Array.from({ length: barrisVisiveis }, (_, indice) => (
          <span
            key={indice}
            className={`cena-taverna__barril cena-taverna__barril--${indice + 1}`}
            data-testid={`taverna-cena-barril-${indice + 1}`}
          >
            <span className="cena-taverna__barril-topo" />
          </span>
        ))}

        <span className="cena-taverna__tapete" />
      </div>
    </div>
  );
}
