/** Partida recente exibida no hub de Experiências: conteúdo e rótulos vêm do app. */
export type ExperienciasHubHistoryEntry = {
  id: string;
  gameId: string;
  title: string;
  href: string;
  score: number;
  playedAtLabel: string;
};
