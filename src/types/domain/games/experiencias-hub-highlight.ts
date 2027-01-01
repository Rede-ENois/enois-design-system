/** Destaque no topo do hub de Experiências (ex.: Palavras, Édraw): conteúdo vem do app. */
export type ExperienciasHubHighlight = {
  id: string;
  title: string;
  kicker: string;
  description: string;
  cta: string;
  href: string;
  tone: "words" | "edraw";
};
