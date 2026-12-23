/** Uma vitrine publicada, resumida num card: no Explorar e na entrada do feed. */
export type PortfolioExploreCard = {
  username: string;
  name: string;
  avatarUrl: string | null;
  /** Título da versão no ar; null quando a página não tem título. */
  title: string | null;
  /** Primeira frase da página publicada; null quando a página não tem texto. */
  headline: string | null;
  /**
   * O título e a frase da página lida numa visita, para completar um card que só recebeu o resumo
   * do catálogo (que traz o título, mas não a frase). Sem nada aqui, o card mostra `headline`.
   */
  preview?: { title: string | null; headline: string | null } | null;
  /** Data da publicação, já formatada para leitura; null quando o app não a tem. */
  publishedAt: string | null;
  href: string;
};
