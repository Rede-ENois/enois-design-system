import type { ExperienciasRankingMessages } from "../../types/messages/experiencias-ranking-messages.js";

export const experienciasRankingMessages: ExperienciasRankingMessages = {
  experienciasRanking: {
    title: (gameTitle) => `Ranking do ${gameTitle}`,
    subtitle: "Recordes validados pelo servidor. Empate fica com quem chegou primeiro.",
    loading: "Carregando o ranking…",
    error: "Não foi possível carregar o ranking agora.",
    retry: "Tentar de novo",
    empty: "Ninguém pontuou ainda. O primeiro lugar está livre.",
    points: (score) => `${score} pts`,
  },
};
