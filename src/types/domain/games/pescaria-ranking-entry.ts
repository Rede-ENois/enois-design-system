/** Entrada do ranking público de coleção da Pescaria de Bolso. */
export type PescariaRankingEntry = {
  rank: number;
  username: string;
  name: string;
  pontuacao: number;
  especies: number;
  capturas: number;
  nivel: number;
};
