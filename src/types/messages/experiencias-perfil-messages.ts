/** Microcopy do painel de sequência diária das Experiências (design system). */
export type ExperienciasPerfilMessages = {
  experienciasPerfil: {
    title: string;
    subtitle: string;
    loading: string;
    error: string;
    retry: string;
    login: string;
    loginAction: string;
    streak: (days: number) => string;
    longest: (days: number) => string;
    playedToday: string;
    playToday: string;
    best: (game: string, score: number, rank: number) => string;
    noBest: (game: string) => string;
  };
};
