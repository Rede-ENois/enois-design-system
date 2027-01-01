/** Cartão do hub de Experiências: conteúdo vem do app; a view só desenha. */
export type ExperienciasHubItem = {
  id: string;
  title: string;
  category: string;
  tagline: string;
  description: string;
  href: string;
  tone: "aim" | "memory" | "timing" | "rhythm" | "fishing" | "dodge" | "pairs" | "cats" | "circuit";
  bestScore: number;
  rewardLabel?: string;
  riskLabel?: string;
  riskFree?: boolean;
};
