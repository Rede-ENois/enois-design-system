import type { ExperienciasPerfilMessages } from "../../types/messages/experiencias-perfil-messages.js";

export const experienciasPerfilMessages: ExperienciasPerfilMessages = {
  experienciasPerfil: {
    title: "Sua sequência",
    subtitle: "Partidas validadas pelo servidor contam um dia de sequência.",
    loading: "Carregando seu progresso…",
    error: "Não foi possível carregar seu progresso agora.",
    retry: "Tentar de novo",
    login: "Entre na sua conta para acompanhar sua sequência e o seu recorde neste jogo.",
    loginAction: "Entrar",
    streak: (days) => (days === 1 ? "1 dia seguido" : `${days} dias seguidos`),
    longest: (days) => `Recorde: ${days} ${days === 1 ? "dia" : "dias"}`,
    playedToday: "Hoje já conta",
    playToday: "Jogue uma partida validada hoje para contar o dia.",
    best: (game, score, rank) => `${game}: ${score} pts · ${rank}º no ranking`,
    noBest: (game) => `${game}: sem recorde ainda`,
  },
};
