/** Uma vitrine publicada, resumida num card: no Explorar e na entrada do feed. */
export type PortfolioExploreCard = {
  username: string;
  name: string;
  avatarUrl: string | null;
  /** Título da versão no ar; null quando a página não tem título. */
  title: string | null;
  /** Primeira frase da página publicada; null quando a página não tem texto. */
  headline: string | null;
  /** Data da publicação, já formatada para leitura; null quando o app não a tem. */
  publishedAt: string | null;
  href: string;
};
