import type { ExperienciasHubMessages } from "../../types/messages/experiencias-hub-messages.js";

export const experienciasHubMessages: ExperienciasHubMessages = {
  experienciasHub: {
    kicker: "Experiências do Énóis",
    title: "Brincadeiras rápidas",
    subtitle: "Um jogo por vez, feito para jogar em poucos minutos e voltar depois.",
    dailyNote:
      "Cada partida que bate a meta paga uma faísca pequena (até 5 por partida). Nos jogos com risco, cada erro devolve faíscas do seu saldo para o cofre.",
    play: "Jogar",
    best: (score) => `Recorde: ${score}`,
    noBest: "Sem recorde ainda",
  },
};
