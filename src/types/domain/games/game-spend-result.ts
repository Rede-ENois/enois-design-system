/** Resposta da página ao pedido `enois:spend`: o jogo só age depois de saber o resultado. */
export type GameSpendResult = {
  requestId: string;
  status: "PAID" | "DECLINED" | "FAILED";
};
