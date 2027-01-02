import type { ExperienciasLojaMessages } from "../../types/messages/experiencias-loja-messages.js";

export const experienciasLojaMessages: ExperienciasLojaMessages = {
  experienciasLoja: {
    title: "Loja cosmética",
    subtitle:
      "Itens de aparência pagos com as Faíscas da sua carteira oficial. São só cosméticos: não mudam pontuação, força nem ranking.",
    loading: "Carregando a loja…",
    loadError: "Não foi possível carregar a loja agora.",
    retry: "Tentar de novo",
    empty: "Nenhum cosmético disponível ainda.",
    owned: "Adquirido",
    ownedBadge: "Seu",
    cosmeticTag: "Cosmético",
    buy: (priceLabel) => `Comprar por ${priceLabel}`,
    buying: "Comprando…",
    buyHint: "A compra sai do saldo de Faíscas e fica guardada na sua conta.",
    wallet: "Ver carteira",
    errorLabel: "Erro na compra",
    successLabel: "Compra concluída",
  },
};
