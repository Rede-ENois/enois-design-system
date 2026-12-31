import type { ReactNode } from "react";

import type { NetworkRedeUser } from "./network-rede-user.js";

/**
 * Como desenhar avatar/nome clicáveis de um card da rede. Sem ele a view usa AppLink para o
 * perfil; o app pode passar o seu próprio popover sem o design system conhecer o roteador.
 */
export type RedeProfileRenderer = (
  user: NetworkRedeUser,
  content: ReactNode,
  part: "avatar" | "name",
) => ReactNode;
