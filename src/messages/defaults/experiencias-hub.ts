import type { ExperienciasHubMessages } from "../../types/messages/experiencias-hub-messages.js";

export const experienciasHubMessages: ExperienciasHubMessages = {
  experienciasHub: {
    kicker: "Experiências do Énóis",
    title: "Brincadeiras rápidas",
    subtitle: "Um jogo por vez, feito para jogar em poucos minutos e voltar depois.",
    dailyNote:
      "Cada jogo paga uma faísca diária pequena ao bater a meta. No Eco, cada erro devolve faíscas do seu saldo para o cofre.",
    play: "Jogar",
    best: (score) => `Recorde: ${score}`,
    noBest: "Sem recorde ainda",
  },
};
