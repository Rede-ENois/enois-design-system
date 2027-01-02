/** Entrada do ranking público por mapa/dificuldade. */
export type FortalezaRankingEntry = {
  rank: number;
  username: string;
  name: string;
  pontuacao: number;
  ondas: number;
  vitoria: boolean;
};
