import type { NotificationsMessages } from "../../types/messages/notifications-messages.js";

export const notificationsMessages = {
  notificationsPopover: {
    title: "Avisos",
    markAllRead: "Ler tudo",
    preferences: "Preferências de notificação",
    overflowCount: "9+",
    tabs: {
      new: "Novas",
      history: "Histórico",
      requests: "Solicitações",
    },
    emptyNew: "Nenhuma notificação nova.",
    emptyHistory: "Nenhum histórico ainda.",
    emptyRequests: "Nenhuma solicitação pendente.",
    unreadLabel: (count) => `${count} ${count === 1 ? "aviso não lido" : "avisos não lidos"}`,
    viewAll: "Ver todos os avisos",
    loadMore: "Carregar mais",
    loadingMore: "Carregando...",
  },
  notificationItem: {
    markRead: "Marcar como lida",
    accept: "Aceitar",
    openActorProfile: (name) => `Abrir o perfil de ${name || "quem interagiu"}`,
  },
  connectionRequestItem: { someone: "Alguém", accept: "Aceitar", reject: "Agora não" },
  notificationPreferences: {
    emailTitle: "E-mail",
    projectsTitle: "Projetos da comunidade",
    communitiesTitle: "Comunidades",
    communityProjects: {
      label: "Novos projetos da comunidade",
      hint: "Receba um aviso no app a cada novo projeto publicado. Desativado por padrão.",
    },
    favoriteCommunityPosts: {
      label: "Publicações em comunidades favoritas",
      hint: "Receba um aviso quando alguém publicar numa comunidade que você favoritou. Desativado por padrão.",
    },
    pushTitle: "Avisos no navegador",
    pushHint: "Escolha o que merece um aviso na hora.",
    silenceTitle: "Silenciar avisos",
    silenceHint: "Estes avisos nem chegam: nada na caixa e nada no navegador.",
    items: {
      weeklyDigest: {
        label: "Resumo semanal",
        hint: "Chega na segunda de manhã com o que rolou na sua rede, só quando houver novidade.",
      },
      pushSocial: {
        label: "Interações",
        hint: "Conexões, comentários, respostas, reações e menções.",
      },
      pushMessages: { label: "Mensagens", hint: "Mensagens diretas." },
      pushGroups: {
        label: "Grupos, blogs e jogos",
        hint: "Novidades dos espaços que você acompanha.",
      },
      pushJobs: { label: "Vagas", hint: "Andamento das suas candidaturas." },
      pushSystem: { label: "Énóis", hint: "Suporte, microprojetos e avisos do Énóis." },
      muteReactions: {
        label: "Não receber avisos de reações",
        hint: "Reações no seu post e no seu comentário não geram aviso.",
      },
      mutePostComments: {
        label: "Não receber avisos de comentários no post",
        hint: "Comentários no seu post não geram aviso. Resposta ao seu comentário e menção continuam.",
      },
    },
    pushOff:
      "Os avisos estão desligados neste dispositivo. Suas escolhas ficam guardadas e passam a valer quando você ligar.",
    enablePush: "Ligar avisos",
    enablingPush: "Ligando…",
    securityNote: "Avisos de segurança e moderação sempre chegam.",
    loading: "Carregando suas preferências",
    loadError: "Não foi possível carregar suas preferências.",
    retry: "Tentar de novo",
    saving: "Salvando…",
    saved: "Preferência salva.",
    saveError: "Não foi possível salvar. Tente de novo.",
  },
} satisfies NotificationsMessages;
