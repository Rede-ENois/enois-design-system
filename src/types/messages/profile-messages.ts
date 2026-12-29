import type { ProfileGardenStyle } from "../domain/profile/profile-garden-style.js";

export type ProfileMessages = {
  /** A festa no perfil de quem faz aniversário hoje (figurinhas voando, balões e o tíquete). */
  birthdayCelebration: {
    title: (name: string) => string;
    body: string;
    dismiss: string;
  };
  editProfileDialog: {
    title: string;
    cancel: string;
    close: string;
    save: string;
    saving: string;
    edit: string;
    remove: string;
    add: string;
    imageUploadError: string;
    showRanking: string;
    showRankingHint: string;
    tabs: { info: string; experiences: string; education: string; certifications: string };
    /** Nome acessível da tira de abas (tablist) do diálogo. */
    tabsLabel: string;
    fields: {
      name: string;
      username: string;
      badges: string;
      aka: string;
      headline: string;
      bio: string;
      company: string;
      location: string;
      birthDate: string;
      availability: string;
      portfolio: string;
      externalLinks: string;
      skills: string;
      goals: string;
    };
    placeholders: {
      username: string;
      aka: string;
      headline: string;
      availability: string;
      portfolio: string;
    };
    openToWork: string;
    mentorAvailable: string;
    recruiterMode: string;
    akaHint: string;
    badgeUpload: string;
    badgeRemove: string;
    badgesHint: string;
    badgesFull: string;
    experienceFields: {
      title: string;
      company: string;
      location: string;
      description: string;
      startDate: string;
      endDate: string;
    };
    educationFields: {
      school: string;
      degree: string;
      field: string;
      description: string;
      startDate: string;
      endDate: string;
    };
    certificationFields: {
      name: string;
      issuer: string;
      description: string;
      issueDate: string;
      expirationDate: string;
      credentialUrl: string;
    };
    emptyExperience: string;
    emptyEducation: string;
    emptyCertification: string;
    currentlyHere: string;
    requiredField: string;
    invalidDate: string;
    endDateRequired: string;
    /** Falha ao salvar um item da sub-lista sem mensagem da API. */
    unexpectedError: string;
  };
  profileBannerDialog: {
    title: string;
    choiceHint: string;
    photoTab: string;
    photo: string;
    photoHint: string;
    htmlTab: string;
    label: string;
    description: string;
    placeholder: string;
    empty: string;
    frameTitle: string;
    save: string;
    remove: string;
    cancel: string;
    saving: string;
    /** An equipped shop banner draws over the own cover. */
    shopBanner: (name: string) => string;
    useOwnCover: string;
  };
  profileBioDialog: {
    action: string;
    title: string;
    label: string;
    description: string;
    placeholder: string;
    empty: string;
    frameTitle: string;
    hint: string;
    save: string;
    cancel: string;
    saving: string;
  };
  profileEditMenu: {
    trigger: string;
    sending: string;
    groups: { profile: string; career: string; look: string };
    info: string;
    infoHint: string;
    photo: string;
    photoHint: string;
    cover: string;
    coverHint: string;
    status: string;
    statusHint: string;
    professional: string;
    professionalSetup: string;
    professionalHint: string;
    resume: string;
    resumeHint: string;
    portfolio: string;
    portfolioHint: string;
    look: string;
    lookHint: string;
    appearance: string;
    appearanceHint: string;
    bioHtml: string;
    bioHtmlHint: string;
  };
  profileResumeDialog: {
    action: string;
    title: string;
    hint: string;
    empty: string;
    upload: string;
    sending: string;
    download: string;
    remove: string;
    wrongType: string;
    tooBig: string;
  };
  profileExperiencesSection: {
    title: string;
    /** No celular a lista nasce recolhida para as publicações não ficarem lá embaixo (#1106). */
    show: (count: number) => string;
    hide: string;
    present: string;
    /** "1 ano e 2 meses": a duração de uma posição, em meses inclusivos. */
    duration: (months: number) => string;
  };
  professionalProfile: {
    back: string;
    edit: string;
    verified: string;
    /** Prefix of the @ line, read by screen readers ("Usuário profissional"). */
    usernameLabel: string;
    credibility: string;
    reputation: string;
    memberSince: string;
    identity: string;
    identityVerified: string;
    about: string;
    skills: string;
    trajectory: string;
    /** "jan. 2023 a mar. 2025" or "jan. 2023 até o momento" (`end` null = still there). */
    period: (start: string | null, end: string | null) => string;
    education: string;
    certifications: string;
    viewCredential: string;
    links: string;
    posts: string;
  };
  profileCityPrivacy: { label: string; hint: string };
  /** "Sou recrutador": declaração da conta que abre a central de recrutamento e o banco. */
  recruiterMode: { label: string; hint: string };
  profileCommunityShelf: {
    communityEyebrow: string;
    communityTitle: string;
    communityDescription: string;
    communityEmpty: string;
    communityAction: string;
    loading: string;
  };
  profileExplorePanel: {
    exploreTitle: string;
    exploreDescription: string;
    dailyGames: string;
    appearance: string;
  };
  profileGarden: {
    /** Biome name as it follows "Jardim" ("do cerrado", "da caatinga"...). */
    style: Record<ProfileGardenStyle, string>;
    /** Accessible description: the style plus every part's stage in words. */
    label: (style: string, parts: string[]) => string;
    /** Each part's stage 0..3 in words. */
    stages: {
      trajectory: readonly [string, string, string, string];
      relations: readonly [string, string, string, string];
      contribution: readonly [string, string, string, string];
      tenure: readonly [string, string, string, string];
    };
    /** Health 0 and 1 in words (2 is the normal garden and says nothing). */
    health: readonly [string, string];
    /** Owner hint for the part that grows next, or for a garden at its peak. */
    hint: {
      trajectory: string;
      relations: string;
      contribution: string;
      tenure: string;
      complete: string;
    };
  };
  profileGamificationPanel: {
    walletEyebrow: string;
    walletCaption: string;
    walletAction: string;
    progressTitle: string;
    reputationLabel: string;
    postsLabel: string;
    progressCaption: string;
    badgesTitle: string;
    badgeAlt: string;
    badgesEmpty: string;
    loading: string;
  };
  profileNetworkDialog: {
    connectionsTitle: (name: string) => string;
    followersTitle: (name: string) => string;
    emptyConnections: string;
    emptyFollowers: string;
    error: string;
    loading: string;
  };
  profileQuickComposer: {
    start: string;
    video: string;
    photo: string;
    article: string;
  };
  profileProjectsSection: {
    title: string;
    /** No celular a lista nasce recolhida para as publicações não ficarem lá embaixo (#1106). */
    show: (count: number) => string;
    hide: string;
    manage: string;
    importFromGithub: string;
    empty: string;
    repo: string;
    diary: string;
    htmlFrame: string;
  };
  projectsManager: {
    title: string;
    hint: string;
    empty: string;
    diary: string;
    modeStructured: string;
    modeHtml: string;
    titleField: string;
    stackField: string;
    stackPlaceholder: string;
    stackHint: string;
    stackDuplicate: string;
    stackRemove: (technology: string) => string;
    repoField: string;
    bannerField: string;
    iconField: string;
    statusField: string;
    descriptionField: string;
    descriptionPlaceholder: string;
    diaryAdd: string;
    diaryText: string;
    diaryDate: (entry: number) => string;
    diaryEntryText: (entry: number) => string;
    add: string;
    save: string;
    remove: string;
    deleteConfirm: string;
    htmlFrame: string;
    edit: string;
    cancel: string;
    close: string;
  };
  projectFormDialog: {
    createTitle: string;
    editTitle: string;
    title: string;
    shortDescription: string;
    description: string;
    url: string;
    repoUrl: string;
    tags: string;
    category: string;
    cover: string;
    coverImage: string;
    uploadCover: string;
    uploadingCover: string;
    removeCover: string;
    slug: string;
    save: string;
    saving: string;
    cancel: string;
  };
  profileSeals: {
    title: string;
    grantedAt: string;
    verified: (count: number) => string;
    /** Faixa do nível: "10–49", ou "50+" quando não tem teto. */
    tierRange: (min: number, max: number | null) => string;
  };
  sealEvidenceList: {
    evidence: string;
    issue: string;
    pullRequest: string;
    loadMore: string;
    loadingEvidence: string;
    evidenceError: string;
  };
  profileContentTabs: {
    all: string;
    posts: string;
    replies: string;
    reposts: string;
    media: string;
    diario: string;
    /** Tooltip shown on the locked REPLIES tab for non-owners. */
    repliesLocked: string;
  };
  profileReplyCard: {
    replyTo: (authorName: string) => string;
  };
  githubImportDialog: {
    title: string;
    description: string;
    reposTitle: string;
    reposHint: string;
    loading: string;
    selectAll: string;
    clear: string;
    fork: string;
    archived: string;
    open: string;
    import: (count: number) => string;
    importing: string;
    error: string;
    empty: string;
    notLinked: string;
    goToSecurity: string;
    readmeTitle: string;
    readmeHint: string;
    readmeUse: string;
    readmeUsing: string;
    readmeMissing: string;
    readmeError: string;
    openReadme: string;
    /** Importação de organização: a seção que fica depois do README. */
    orgsTitle: string;
    orgsHint: string;
    orgsChoose: string;
    orgOpenOnGithub: (login: string) => string;
    orgsLoading: string;
    orgsError: string;
    orgsEmpty: string;
    reposError: string;
    emptyOrgs: string;
    stars: (count: number) => string;
    forks: (count: number) => string;
    updated: (label: string) => string;
  };

  profileGallery: {
    loading: string;
    error: string;
    empty: string;
    loadMore: string;
    openPhoto: string;
    revealPhoto: string;
    prev: string;
    next: string;
    counter: (index: number, total: number) => string;
    zoomIn: string;
    zoomOut: string;
    resetZoom: string;
  };
};
