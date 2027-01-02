/** Conquista exibida no hub: textos e estado vêm do app; a view só desenha. */
export type ExperienciasHubAchievement = {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
  achievedAtLabel?: string;
};
