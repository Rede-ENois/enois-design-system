/** Nível, XP, conchas e progresso do livro da pessoa pescadora. */
export type PescariaJogador = {
  nivel: number;
  xp: number;
  xpNivelAtual: number;
  xpProximoNivel: number | null;
  conchas: number;
  totalCapturas: number;
  especiesDescobertas: number;
  especiesTotal: number;
};
