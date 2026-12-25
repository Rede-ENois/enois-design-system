import type { AccountMessages } from "../../types/messages/account-messages.js";

export const accountMessages: AccountMessages = {
  accountMenu: {
    trigger: "Menu da conta",
    profile: "Ver meu perfil",
    wallet: "Carteira",
    account: "Conta e segurança",
    support: "Ajuda e suporte",
    guardian: "Supervisão parental",
    moderator: "Painel de moderador",
    theme: "Tema",
    logout: "Sair",
    loggingOut: "Saindo...",
  },
  accountSettings: {
    title: "Conta e segurança",
    description: "E-mail, senha, privacidade, avisos e tudo o que é da sua conta.",
    access: "Acesso",
    privacy: "Privacidade e moderação",
    danger: "Encerrar conta",
    changeEmail: "Alterar e-mail",
    changePassword: "Trocar senha",
    appearance: "Aparência e personalização",
    linkedAccounts: "Contas vinculadas",
    linkedGames: "Jogos vinculados",
    security: "Segurança e verificação",
    blockedUsers: "Usuários bloqueados",
    myReports: "Minhas denúncias",
    sanctions: "Penalidades",
    deleteAccount: "Excluir conta",
    mutedUsers: "Pessoas silenciadas",
    guardian: "Supervisão parental",
    preferences: "Preferências",
    notificationPreferences: "Preferências de aviso",
    feedPreferences: "Preferências de feed",
    healthyUsage: "Uso saudável",
    project: "O Énóis",
    supportUs: "Apoie o Énóis",
    revealSensitiveMedia: "Revelar mídia sensível",
    revealSensitiveMediaHint:
      "Mostra sem o véu as fotos marcadas como sensíveis no feed, no perfil e na colagem.",
    hints: {
      changeEmail: "O e-mail que entra na conta e recebe os avisos.",
      changePassword: "A senha usada para entrar.",
      appearance: "Tema e cores do app, aparência do perfil, pausa, avisos e o que você quer ver.",
      linkedAccounts: "Google, Apple e LinkedIn ligados à sua conta.",
      linkedGames: "Plataformas de jogos que mostram sua atividade.",
      security: "Verificação, senha de dois fatores e selos.",
      blockedUsers: "Quem você bloqueou e não vê seus posts.",
      myReports: "O que você denunciou e em que pé está.",
      sanctions: "Avisos e punições aplicados à sua conta.",
      deleteAccount: "Apaga a conta e os seus dados. Não dá para desfazer.",
      mutedUsers: "Quem não aparece nos seus avisos nem na sua rede.",
      guardian: "Quem acompanha a conta de um menor de idade.",
      notificationPreferences: "O que gera aviso e por onde ele chega.",
      feedPreferences: "Como o feed escolhe e ordena o que você vê.",
      healthyUsage: "Pausa, limite de tempo e lembrete de descanso.",
      supportUs: "Ajude a manter o Énóis no ar.",
    },
  },
  accountAppearance: {
    title: "Aparência e personalização",
    description:
      "Tema e cores do app, aparência do perfil, pausa, avisos e o que você quer ver, tudo num lugar só.",
    back: "Voltar para a conta",
    sectionsLabel: "Seções de aparência e personalização",
    appTheme: "Tema e cores do app",
    appThemeHint: "Vale para quem está olhando: acompanha a conta e este aparelho.",
    profileLook: "Aparência do perfil",
    profileLookHint: "O visual da sua vitrine, que quem visita vê.",
    wellbeing: "Uso saudável e personalização",
    wellbeingHint: "Pausa, lembrete de descanso, lite, BATATA e o que você quer ver.",
    notifications: "Avisos e notificações",
    notificationsHint: "O que chega no navegador e por e-mail.",
    privacy: "Privacidade",
    privacyHint: "O que aparece revelado para você no feed, no perfil e na colagem.",
    revealSensitiveMedia: "Revelar mídia sensível",
    revealSensitiveMediaHint:
      "Mostra sem o véu as fotos marcadas como sensíveis no feed, no perfil e na colagem.",
  },
  pushToggle: {
    on: "Notificações no celular ativadas",
    off: "Ativar notificações no celular",
    working: "Ativando...",
  },
  ageGate: {
    title: "Confirme sua data de nascimento",
    description:
      "A plataforma exige a data de nascimento para publicar, comentar e enviar mensagens. Ela fica guardada com a sua conta e não aparece para outras pessoas.",
    label: "Data de nascimento",
    confirm: "Confirmar e continuar",
    later: "Agora não",
    invalid: "Confira a data: ela não pode estar no futuro.",
    parental: {
      title: "Conta de adolescente protegida",
      description:
        "Sua conta é de menor de 18 anos. Para publicar, comentar e enviar mensagens, um responsável legal precisa autorizar o uso da rede.",
      howItWorks:
        "Envie o convite para o e-mail do seu responsável. Ele precisa entrar no Énóis com uma conta de adulto e aceitar o convite. Até lá, a conta fica somente leitura.",
      emailLabel: "E-mail do responsável",
      invite: "Enviar convite",
      inviting: "Enviando...",
      sentFor: (email) => `Convite enviado para ${email}.`,
      waiting:
        "Quando o responsável aceitar, a conta é liberada. Se ele já aceitou, verifique de novo.",
      checkAgain: "Verificar de novo",
      checking: "Verificando...",
      later: "Agora não",
      invalidEmail: "Informe um e-mail válido.",
    },
  },
  changeEmailDialog: {
    title: "Alterar e-mail",
    description:
      "Enviaremos um link de confirmação para o novo endereço. A troca só vale depois do clique.",
    current: (email) => `E-mail atual: ${email}`,
    newEmail: "Novo e-mail",
    newEmailPlaceholder: "novo@exemplo.com",
    password: "Senha atual",
    passwordHint: "Confirme sua senha para concluir a troca.",
    action: "Salvar e-mail",
    saving: "Salvando...",
    success:
      "Enviamos um link de confirmação para o novo e-mail. Abra a mensagem para concluir a troca.",
    invalidEmail: "Digite um e-mail válido.",
    sameEmail: "Esse já é o seu e-mail atual.",
    close: "Fechar",
  },
  changePasswordDialog: {
    title: "Trocar senha",
    titleCreate: "Criar senha",
    description: "Por segurança, você entrará de novo com a nova senha.",
    descriptionCreate:
      "Sua conta entrou por login social e ainda não tem senha. Crie uma para ligar o segundo fator e entrar sem o provedor.",
    current: "Senha atual",
    newPassword: "Nova senha",
    confirm: "Confirmar nova senha",
    action: "Salvar nova senha",
    actionCreate: "Criar senha",
    saving: "Salvando...",
    tooShort: "A senha precisa ter pelo menos 8 caracteres.",
    mismatch: "As senhas não conferem.",
  },
  deleteAccountDialog: {
    title: "Excluir conta",
    description: "Esta ação é permanente e não pode ser desfeita.",
    consequences: [
      "Seus dados de perfil (nome, e-mail, bio e links) são removidos.",
      "Você perde o acesso à conta e precisa criar outra para voltar.",
      "O conteúdo já publicado fica atribuído a um perfil anonimizado.",
    ],
    password: "Confirme com sua senha",
    confirm: "Entendo que a exclusão é permanente.",
    action: "Excluir minha conta",
    deleting: "Excluindo...",
  },
  linkedAccountsDialog: {
    title: "Contas vinculadas",
    description:
      "Vincule um provedor para entrar com um clique. Nunca vinculamos automaticamente: só a partir de uma conta que já é sua.",
    linked: "Vinculado",
    notLinked: "Não vinculado",
    link: (provider) => `Vincular ${provider}`,
    unlink: "Desvincular",
    linkedinSync: {
      toggle: "Publicar no LinkedIn o que sai pelo perfil profissional",
      toggleHint:
        "Cada publicação nova do seu perfil profissional vira um post no LinkedIn com o link do Énóis. O perfil pessoal nunca vai para o LinkedIn.",
      lastShareOk: "Última tentativa: o LinkedIn aceitou · ",
      lastShareFailed: (detail) =>
        detail === "HTTP_401" || detail === "HTTP_403"
          ? "A última tentativa não foi: o LinkedIn recusou a permissão. Reconecte o LinkedIn e publique de novo. · "
          : detail === "HTTP_422"
            ? "A última tentativa não foi: o LinkedIn recusou o conteúdo do post. · "
            : `A última tentativa não foi (${detail}). Reconecte o LinkedIn e publique de novo. · `,
      notReady: "Reconecte o LinkedIn para autorizar a publicação em seu nome.",
      serverKey:
        "A publicação no LinkedIn ainda não está disponível nesta instalação. Avise o time de suporte.",
      reconnect: "Reconectar LinkedIn",
      reconnectHint:
        'Se o LinkedIn mostrar “Ocorreu um erro”, o app do Énóis ainda não tem o produto "Share on LinkedIn" (w_member_social) aprovado. É uma aprovação do LinkedIn, não um problema da sua conta.',
    },
  },
  linkedInSyncPrompt: {
    promptTitle: "Levar o seu perfil profissional para o LinkedIn?",
    promptBody:
      "As próximas publicações do seu perfil profissional no Énóis podem sair também no seu feed do LinkedIn, com o link para o post original. O perfil pessoal nunca é compartilhado. Você pode mudar isso depois em Contas vinculadas.",
    notReady: "Reconecte o LinkedIn para autorizar a publicação em seu nome.",
    serverKey:
      "A publicação no LinkedIn ainda não está disponível nesta instalação. Avise o time de suporte.",
    yes: "Sim, sincronizar",
    no: "Não, obrigado",
    close: "Fechar",
  },
  blockUserDialog: {
    blockUser: "Bloquear",
    unblockUser: "Desbloquear",
    blockTitle: (name) => `Bloquear ${name}?`,
    unblockTitle: (name) => `Desbloquear ${name}?`,
    blockDescription:
      "A pessoa some para você: os posts, comentários e notificações dela deixam de aparecer, e a conexão é desfeita. Ela não é avisada. Isso vale para sempre, até você desbloquear.",
    unblockDescription:
      "O conteúdo dela volta a aparecer para você. Nada é restaurado automaticamente além disso (a conexão precisa ser refeita).",
    blockError: "Não foi possível concluir. Tente novamente.",
    cancel: "Cancelar",
  },
};
