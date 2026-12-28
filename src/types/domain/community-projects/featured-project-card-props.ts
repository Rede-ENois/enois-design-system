import type { FeaturedProjectData } from "./featured-project-data.js";

export type FeaturedProjectCardProps = {
  /** Projeto sorteado; ausente quando não há nenhum elegível (o card some). */
  project: FeaturedProjectData | null;
  /** Endereço do catálogo de projetos da comunidade. */
  projectsHref: string;
  loading?: boolean;
  error?: boolean;
  onRetry?: () => void;
};
