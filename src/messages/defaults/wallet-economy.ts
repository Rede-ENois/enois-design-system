import type { WalletEconomyMessages } from "../../types/messages/wallet-economy-messages.js";

export const walletEconomyMessages: WalletEconomyMessages = {
  economy: {
    summaryTitle: "Como você recebe",
    rbuLabel: "Renda básica diária",
    rbuToday: "Você já recebeu o crédito de hoje.",
    rbuPending: "O crédito de hoje ainda vai cair.",
    rpaLabel: "Recompensa por contribuição",
    rpaEmpty: "Nenhum título pago ainda.",
    loadError: "Não foi possível carregar o resumo da economia.",
    retry: "Tentar novamente",
    rewardsTitle: "Seus recebimentos",
    rewardsEmpty: "Nenhum recebimento registrado.",
    rewardsHint:
      "Cada recebimento diz por que existe: a renda básica é de todos; os títulos do RPA vêm de contribuições avaliadas.",
    rewardsMore: (hidden) => `Mostrar mais ${hidden} recebimento(s)`,
    titlesTitle: "Títulos",
    kind: {
      rbu: "Renda básica",
      rpa: "Contribuição",
    },
    reasonLabel: "Motivo",
  },
  transferFee: {
    title: "Antes de enviar",
    amount: "Valor",
    fee: "Taxa",
    total: "Total que sai da sua carteira",
    received: "Quem recebe",
    exempt: "Sem taxa",
    franchiseLeft: (value) => `Franquia mensal restante: ${value}`,
    loading: "Calculando a taxa…",
    error:
      "Não foi possível calcular a taxa agora. O envio será recusado se a taxa não puder ser calculada.",
  },
  adminEconomy: {
    title: "Economia da carteira",
    retry: "Tentar novamente",
    loadError: "Não foi possível carregar o status da economia.",
    rpaLabel: "RPA",
    rpaCycle: "Ciclo do RPA",
    rpaNoCycle: "Nenhum ciclo calculado ainda.",
    rpaDomains: "Orçamento por domínio do RPA",
    domain: "Domínio",
    budget: "Orçamento",
    spent: "Pago",
    unused: "Sobrou",
    state: {
      OPEN: "Aberto",
      SETTLED: "Calculado",
      CLOSED: "Fechado",
    },
  },
};
