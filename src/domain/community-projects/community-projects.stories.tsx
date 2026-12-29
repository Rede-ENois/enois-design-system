import type { Meta, StoryObj } from "@storybook/react-vite";

import { FeaturedProjectCard } from "./featured-project-card.js";
import { ProjectOwnerActions } from "./project-owner-actions.js";

const meta: Meta = {
  title: "Domain/CommunityProjects",
};

export default meta;

const cover =
  "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0ODAiIGhlaWdodD0iMjcwIiB2aWV3Qm94PSIwIDAgNDgwIDI3MCI+CjxkZWZzPjxsaW5lYXJHcmFkaWVudCBpZD0iZyIgeDE9IjAiIHkxPSIwIiB4Mj0iMSIgeTI9IjEiPjxzdG9wIHN0b3AtY29sb3I9IiM2NzQ2ZjUiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiNhNzhiZmEiLz48L2xpbmVhckdyYWRpZW50PjwvZGVmcz4KPHJlY3Qgd2lkdGg9IjQ4MCIgaGVpZ2h0PSIyNzAiIGZpbGw9InVybCgjZykiLz4KPGNpcmNsZSBjeD0iMzgwIiBjeT0iNzAiIHI9IjkwIiBmaWxsPSIjZmZmZmZmIiBmaWxsLW9wYWNpdHk9Ii4xOCIvPgo8Y2lyY2xlIGN4PSIxMDAiIGN5PSIyMzAiIHI9IjEyMCIgZmlsbD0iIzAwMDAwMCIgZmlsbC1vcGFjaXR5PSIuMTIiLz4KPHJlY3QgeD0iMTkwIiB5PSI5NSIgd2lkdGg9IjEwMCIgaGVpZ2h0PSI4MCIgcng9IjEyIiBmaWxsPSIjZmZmZmZmIiBmaWxsLW9wYWNpdHk9Ii44NSIvPgo8cmVjdCB4PSIyMTAiIHk9IjExNSIgd2lkdGg9IjYwIiBoZWlnaHQ9IjgiIHJ4PSI0IiBmaWxsPSIjNjc0NmY1Ii8+CjxyZWN0IHg9IjIxMCIgeT0iMTMzIiB3aWR0aD0iNDAiIGhlaWdodD0iOCIgcng9IjQiIGZpbGw9IiM2NzQ2ZjUiIGZpbGwtb3BhY2l0eT0iLjYiLz4KPC9zdmc+";
const project = {
  title: "RetroWikiOS",
  summary: "Temas retrô para deixar a Wikipédia com cara de outra época.",
  author: "ana",
  cover,
  category: "WEB",
  href: "#",
};

export const Featured: StoryObj = {
  render: () => (
    <div className="max-w-xs">
      <FeaturedProjectCard project={project} projectsHref="#" />
    </div>
  ),
};

export const FeaturedDark: StoryObj = {
  ...Featured,
  globals: { theme: "dark" },
};

export const FeaturedWithoutCover: StoryObj = {
  render: () => (
    <div className="max-w-xs">
      <FeaturedProjectCard project={{ ...project, cover: null }} projectsHref="#" />
    </div>
  ),
};

export const FeaturedLoading: StoryObj = {
  render: () => (
    <div className="max-w-xs">
      <FeaturedProjectCard project={null} projectsHref="#" loading />
    </div>
  ),
};

export const FeaturedError: StoryObj = {
  render: () => (
    <div className="max-w-xs">
      <FeaturedProjectCard project={null} projectsHref="#" error onRetry={() => undefined} />
    </div>
  ),
};

export const OwnerActions: StoryObj = {
  render: () => (
    <div className="max-w-md">
      <ProjectOwnerActions onEdit={() => undefined} onDelete={() => undefined} />
    </div>
  ),
};

export const OwnerActionsDark: StoryObj = {
  ...OwnerActions,
  globals: { theme: "dark" },
};

export const FeaturedLongText: StoryObj = {
  render: () => (
    <div className="max-w-xs">
      <FeaturedProjectCard
        project={{
          ...project,
          title:
            "Um projeto com um título bem longo que precisa continuar legível dentro da coluna lateral do feed",
          summary:
            "Resumo bem comprido para conferir que o cartão limita as linhas e não empurra a coluna lateral, mesmo quando a descrição fala bastante sobre o projeto e suas ideias.",
          author: "pessoa-com-um-nome-de-usuario-extremamente-comprido",
          category: "CATEGORIA-MUITO-COMPRIDA",
        }}
        projectsHref="#"
      />
    </div>
  ),
};

export const FeaturedEmpty: StoryObj = {
  parameters: {
    docs: {
      description: {
        story: "Sem projeto elegível o cartão não aparece: o render devolve null.",
      },
    },
  },
  render: () => <FeaturedProjectCard project={null} projectsHref="#" />,
};
