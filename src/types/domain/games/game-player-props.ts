import type { ReactNode } from "react";

import type { GameIdentityGrant } from "./game-identity-grant.js";
import type { GameLinkResult } from "./game-link-result.js";
import type { GameShareRequest } from "./game-share-request.js";
import type { GameSpendRequest } from "./game-spend-request.js";
import type { GameSpendResult } from "./game-spend-result.js";

export type GamePlayerProps = {
  url: string;
  title: string;
  aspect?: string | null;
  playable?: boolean;
  autoStart?: boolean;
  tallOnMobile?: boolean;
  /** Sem `identity` o player não responde pedidos de identidade (ex.: moderação). */
  identity?: GameIdentityGrant | null;
  stats?: ReactNode;
  onStart?: (retry: boolean, session: number) => void;
  /**
   * O jogo pediu para vincular o progresso à conta (`enois:link`): a página mostra o
   * consentimento e responde com `linkResult`.
   */
  onLinkRequest?: (session: number) => void;
  /** A decisão do pedido de vínculo daquela sessão do quadro (`null` = ainda decidindo). */
  linkResult?: GameLinkResult | null;
  onShareRequest?: (request: GameShareRequest, session: number) => void;
  onSpendRequest?: (request: GameSpendRequest, session: number) => void;
  /**
   * O que a página já sabe daquele pedido: `PAID`/`DECLINED`/`FAILED` vão de volta ao jogo como
   * resposta ao `enois:spend`. Ausente (`undefined`) enquanto a decisão não existe.
   */
  spendResult?: GameSpendResult | null;
};
