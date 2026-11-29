import type { Meta, StoryObj } from "@storybook/react-vite";

import { PortfolioCard } from "./portfolio-card.js";

const meta: Meta = {
  title: "Domain/Portfolio",
};

export default meta;

export const CardComVitrine: StoryObj = {
  render: () => (
    <div className="max-w-sm">
      <PortfolioCard
        card={{
          username: "ana",
          name: "Ana Beatriz",
          avatarUrl: null,
          title: "Ana Beatriz Souza",
          headline: "Desenho e construo interfaces para projetos comunitários.",
          publishedAt: "25/11/2026",
          href: "/portfolio/ana",
        }}
        editorHref="/portfolio/editar"
      />
    </div>
  ),
};

export const CardDaPropriaVitrine: StoryObj = {
  render: () => (
    <div className="max-w-sm">
      <PortfolioCard
        card={{
          username: "ana",
          name: "Ana Beatriz",
          avatarUrl: null,
          title: "Ana Beatriz Souza",
          headline: "Desenho e construo interfaces para projetos comunitários.",
          publishedAt: "25/11/2026",
          href: "/portfolio/ana",
        }}
        editorHref="/portfolio/editar"
        mine
        onShare={() => {}}
        shareStatus="copied"
      />
    </div>
  ),
};

export const CardSemVitrine: StoryObj = {
  render: () => (
    <div className="max-w-sm">
      <PortfolioCard card={null} editorHref="/portfolio/editar" />
    </div>
  ),
};
