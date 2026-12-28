/** Dados de exibição do projeto sorteado no card de destaque do feed. */
export type FeaturedProjectData = {
  title: string;
  summary?: string | null;
  author?: string | null;
  cover?: string | null;
  category?: string | null;
  href: string;
};
