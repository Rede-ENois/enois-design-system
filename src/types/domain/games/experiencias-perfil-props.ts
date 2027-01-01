/** Resumo de sequência diária e recorde pessoal por jogo; texto vem de useMessages(). */
export type ExperienciasPerfilProps = {
  gameTitle: string;
  authenticated: boolean;
  loading: boolean;
  error: boolean;
  onRetry: () => void;
  loginHref: string;
  streakDays: number;
  longestStreak: number;
  playedToday: boolean;
  bestScore: number;
  rank: number;
};
