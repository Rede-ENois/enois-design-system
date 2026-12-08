import { useState } from "react";

import type { Meta, StoryObj } from "@storybook/react-vite";

import type { FrameShopOrder } from "../../types/domain/wallet/frame-shop-order.js";

import { AdminEconomyPanel } from "./admin-economy-panel.js";
import { EconomyRewardsList } from "./economy-rewards-list.js";
import { EconomySummaryCard } from "./economy-summary-card.js";
import { FrameShop } from "./frame-shop.js";
import { TransferFeePreview } from "./transfer-fee-preview.js";

const meta: Meta = {
  title: "Domain/Wallet",
};

export default meta;

const items = ["ambar", "esmeralda", "violeta", "aurora", "pulsar", "solar"].map((name, index) => ({
  id: `moldura-${name}`,
  name,
  description: "Moldura de demonstração",
  priceLabel: "2",
  owned: index % 2 === 0,
  equipped: index === 0,
}));

const user = { name: "Ana Souza", username: "ana", headline: "Dev front-end" };

export const Shop: StoryObj = {
  render: function ShopStory() {
    const [order, setOrder] = useState<FrameShopOrder>("oldest");
    return (
      <FrameShop
        items={items}
        user={user}
        order={order}
        onOrderChange={setOrder}
        onRetry={() => {}}
        onBuy={() => {}}
        onEquip={() => {}}
      />
    );
  },
};

export const Owned: StoryObj = {
  render: () => (
    <FrameShop
      onlyOwned
      items={items}
      user={user}
      order="oldest"
      onOrderChange={() => {}}
      onRetry={() => {}}
      onBuy={() => {}}
      onEquip={() => {}}
    />
  ),
};

export const Error: StoryObj = {
  render: () => (
    <FrameShop
      error
      order="oldest"
      onOrderChange={() => {}}
      onRetry={() => {}}
      onBuy={() => {}}
      onEquip={() => {}}
    />
  ),
};

export const EconomySummary: StoryObj = {
  render: () => (
    <EconomySummaryCard
      summary={{
        balanceLabel: "1.042,00 faíscas",
        rbuDailyLabel: "3,00 faíscas por dia",
        rbuTodayReceived: true,
        rbuNotice: "A renda básica é de todos, todos os dias, mesmo quem não entrou.",
        rpaTotalLabel: "27,50 faíscas",
        rpaNotice: "Títulos de contribuição avaliados no último ciclo.",
      }}
    />
  ),
};

export const EconomyRewards: StoryObj = {
  render: () => (
    <EconomyRewardsList
      rewards={[
        {
          kind: "rbu",
          title: "Renda básica de hoje",
          reason: "Direito de todos os dias.",
          amountLabel: "3,00 faíscas",
          dateLabel: "04/12",
        },
        {
          kind: "rpa",
          title: "Publicação recompensada",
          reason: "Gerou conversa de verdade (3 pessoas comentaram).",
          amountLabel: "9,50 faíscas",
          dateLabel: "02/12",
        },
      ]}
    />
  ),
};

export const TransferFee: StoryObj = {
  render: () => (
    <TransferFeePreview
      fee={{
        amountLabel: "120,00 faíscas",
        feeLabel: "2,40 faíscas",
        totalLabel: "122,40 faíscas",
        receivedLabel: "120,00 faíscas",
        exempt: false,
        exemptReason: null,
        franchiseLeftLabel: "0,00 faíscas",
      }}
    />
  ),
};

export const AdminEconomy: StoryObj = {
  render: () => (
    <AdminEconomyPanel
      status={[
        { label: "Reserva do RBU", value: "1.200,00 faíscas" },
        { label: "Projeção anual do RBU", value: "21.000,00 faíscas" },
      ]}
      rpaBudgetLabel="200,00 faíscas"
      rpaBaseTitleLabel="10,00 faíscas"
      currentCycle={{ id: "rpa-2026W49", state: "SETTLED" }}
      domainBudgets={[
        { domain: "PUBLICATIONS", budgetLabel: "28,00", spentLabel: "12,00", unusedLabel: "16,00" },
        { domain: "COMMENTS", budgetLabel: "17,00", spentLabel: "17,00", unusedLabel: "0,00" },
      ]}
    />
  ),
};
