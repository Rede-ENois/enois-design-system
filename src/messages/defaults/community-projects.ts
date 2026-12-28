import type { CommunityProjectsMessages } from "../../types/messages/community-projects-messages.js";

export const communityProjectsMessages: CommunityProjectsMessages = {
  featuredProjectCard: {
    title: "Projeto em destaque",
    open: "Abrir projeto",
    seeAll: "Ver todos os projetos",
    by: (author) => `por ${author}`,
    loading: "Carregando projeto em destaque…",
    error: "Não foi possível carregar o destaque agora.",
    retry: "Tentar de novo",
  },
  projectOwnerActions: {
    title: "Você é o dono deste projeto",
    hint: "Editar atualiza a página na hora, sem nova moderação. Excluir apaga o projeto e tira do catálogo e do destaque.",
    edit: "Editar projeto",
    remove: "Excluir projeto",
  },
};
