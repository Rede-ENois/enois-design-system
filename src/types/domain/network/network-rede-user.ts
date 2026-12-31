import type { AuthorNameStyle } from "../name/author-name-style.js";

/** Pessoa exibida na página /rede (sugestão ou conexão). */
export type NetworkRedeUser = {
  id: string;
  username: string;
  name: string;
  headline: string;
  avatar: string | null;
  avatarFrame?: string | null;
  /** Personalização do nome (tema/fonte/cor); ausente = padrão. */
  nameStyle?: AuthorNameStyle | null;
  /** Só em sugestões: conexões em comum com quem lê. */
  mutualConnections?: number | null;
};
