export type AccountMessages = {
  accountMenu: {
    trigger: string;
    profile: string;
    wallet: string;
    account: string;
    support: string;
    guardian: string;
    moderator: string;
    theme: string;
    logout: string;
    loggingOut: string;
  };

  accountSettings: {
    title: string;
    description: string;
    access: string;
    privacy: string;
    danger: string;
    changeEmail: string;
    changePassword: string;
    appearance: string;
    linkedAccounts: string;
    linkedGames: string;
    security: string;
    blockedUsers: string;
    myReports: string;
    sanctions: string;
    deleteAccount: string;
    mutedUsers: string;
    guardian: string;
    preferences: string;
    notificationPreferences: string;
    feedPreferences: string;
    healthyUsage: string;
    project: string;
    supportUs: string;
    /** Preferência de mídia sensível: linha com interruptor na seção de preferências. */
    revealSensitiveMedia: string;
    revealSensitiveMediaHint: string;
    /** Texto curto de cada linha: o que a tela faz, sem precisar abrir para descobrir. */
    hints: {
      changeEmail: string;
      changePassword: string;
      appearance: string;
      linkedAccounts: string;
      linkedGames: string;
      security: string;
      blockedUsers: string;
      myReports: string;
      sanctions: string;
      deleteAccount: string;
      mutedUsers: string;
      guardian: string;
      notificationPreferences: string;
      feedPreferences: string;
      healthyUsage: string;
      supportUs: string;
    };
  };
  /** Página única de "Aparência e personalização": tema do app, perfil, bem-estar, avisos e privacidade. */
  accountAppearance: {
    title: string;
    description: string;
    back: string;
    sectionsLabel: string;
    appTheme: string;
    appThemeHint: string;
    profileLook: string;
    profileLookHint: string;
    wellbeing: string;
    wellbeingHint: string;
    notifications: string;
    notificationsHint: string;
    privacy: string;
    privacyHint: string;
    revealSensitiveMedia: string;
    revealSensitiveMediaHint: string;
  };
  pushToggle: { on: string; off: string; working: string };
  ageGate: {
    title: string;
    description: string;
    label: string;
    confirm: string;
    later: string;
    invalid: string;
    parental: {
      title: string;
      description: string;
      howItWorks: string;
      emailLabel: string;
      invite: string;
      inviting: string;
      sentFor: (email: string) => string;
      waiting: string;
      checkAgain: string;
      checking: string;
      later: string;
      invalidEmail: string;
    };
  };
  changeEmailDialog: {
    title: string;
    description: string;
    current: (email: string) => string;
    newEmail: string;
    newEmailPlaceholder: string;
    password: string;
    passwordHint: string;
    action: string;
    saving: string;
    success: string;
    invalidEmail: string;
    sameEmail: string;
    close: string;
  };
  changePasswordDialog: {
    title: string;
    titleCreate: string;
    description: string;
    descriptionCreate: string;
    current: string;
    newPassword: string;
    confirm: string;
    action: string;
    actionCreate: string;
    saving: string;
    tooShort: string;
    mismatch: string;
  };
  deleteAccountDialog: {
    title: string;
    description: string;
    consequences: readonly string[];
    password: string;
    confirm: string;
    action: string;
    deleting: string;
  };
  linkedAccountsDialog: {
    title: string;
    description: string;
    linked: string;
    notLinked: string;
    link: (provider: string) => string;
    unlink: string;
    linkedinSync: {
      toggle: string;
      toggleHint: string;
      lastShareOk: string;
      lastShareFailed: (detail: string) => string;
      notReady: string;
      serverKey: string;
      reconnect: string;
      reconnectHint: string;
    };
  };
  linkedInSyncPrompt: {
    promptTitle: string;
    promptBody: string;
    notReady: string;
    serverKey: string;
    yes: string;
    no: string;
    close: string;
  };
  blockUserDialog: {
    blockUser: string;
    unblockUser: string;
    blockTitle: (name: string) => string;
    unblockTitle: (name: string) => string;
    blockDescription: string;
    unblockDescription: string;
    blockError: string;
    cancel: string;
  };
};
