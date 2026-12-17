import type { ShellMessages } from "../../types/messages/shell-messages.js";

export const shellMessages: ShellMessages = {
  appBrand: { prefix: "É", accent: "nóis" },
  authenticatedAppHeader: { openMenu: "Abrir menu" },
  guestAppHeader: { enter: "Entrar" },
  exploreHub: {
    title: "Explorar",
    searchLabel: "Procurar no Énóis",
    searchPlaceholder: "Ache qualquer coisa: carteira, vagas, jogos...",
    empty: "Nada com esse nome por aqui. Tente outra palavra.",
    loading: "Preparando o Explorar...",
    error: "Não foi possível carregar o Explorar agora.",
    retry: "Tentar de novo",
    rooms: (count: number) => (count === 1 ? "1 sala" : `${count} salas`),
  },
  navigationLinks: {
    myCommunities: "Suas comunidades",
    favoriteCommunities: "Favoritas",
    showCommunityList: (section, count) => `${section} (${count}): mostrar`,
    hideCommunityList: (section) => `${section}: recolher`,
    sections: { community: "Comunidade", work: "Trabalho" },
  },
  contextSwitcher: {
    label: "Interface",
    social: "Social",
    professional: "Profissional",
    socialHint: "Comunidades, conversas e a vida no Énóis.",
    professionalHint: "Vagas, serviços e o seu trabalho.",
    setupProfessional: "Ative seu perfil profissional",
    switchToSocial: "Ir para a interface social",
    switchToProfessional: "Ir para a interface profissional",
  },
  platformSpacesCard: {
    title: "Novidades para explorar",
    subtitle: "Loja, marketplace, freelances e projetos da comunidade.",
  },
};
