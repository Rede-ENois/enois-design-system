import type { ExperienciasHubMessages } from "../../types/messages/experiencias-hub-messages.js";

export const experienciasHubMessages: ExperienciasHubMessages = {
  experienciasHub: {
    kicker: "Minigames do Énóis",
    title: "Minigames",
    subtitle: "Um jogo por vez, feito para jogar em poucos minutos e voltar depois.",
    dailyNote:
      "Cada partida que bate a meta paga uma faísca pequena (até 5 por partida). Nos jogos com risco, cada erro devolve faíscas do seu saldo para o cofre.",
    highlightsTitle: "Comece por aqui",
    highlightBadge: "Destaque",
    historyTitle: "Últimas partidas",
    historyScore: (score) => `${score} pontos`,
    achievementsTitle: "Conquistas",
    achievementsProgress: (unlocked, total) => `${unlocked} de ${total}`,
    achievementUnlocked: "Conquistada",
    achievementLocked: "Bloqueada",
    balanceTitle: "Saldo",
    balanceOpen: "Abrir carteira",
    play: "Jogar",
    best: (score) => `Recorde: ${score}`,
    noBest: "Sem recorde ainda",
    filterLabel: "Filtrar por categoria",
    allCategory: "Todas",
    favoritesCategory: "Favoritos",
    favoriteAdd: (title) => `Favoritar ${title}`,
    favoriteRemove: (title) => `Remover ${title} dos favoritos`,
    favoritesEmpty:
      "Nenhum jogo favoritado ainda. Toque na estrela de um cartão para guardar aqui.",
    emptyFilter: "Nenhum jogo para mostrar aqui.",
  },
};
