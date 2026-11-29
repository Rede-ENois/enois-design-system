import type { PortfolioExploreMessages } from "../../types/messages/portfolio-explore-messages.js";

export const portfolioExploreMessages: PortfolioExploreMessages = {
  portfolioExplore: {
    title: "Vitrines da comunidade",
    description: "O que cada pessoa escolheu mostrar de si.",
    mine: "Sua vitrine",
    mineHeadline: "Publique a sua página e as peças do seu trabalho.",
    open: "Abrir vitrine",
    editor: "Editar minha vitrine",
    loading: "Carregando vitrines",
    share: "Compartilhar",
    publishedOn: (date) => `Publicada em ${date}`,
    shareStatus: {
      idle: "",
      copied: "Link copiado",
      shared: "Vitrine compartilhada",
      error: "Não deu para compartilhar agora",
    },
  },
};
