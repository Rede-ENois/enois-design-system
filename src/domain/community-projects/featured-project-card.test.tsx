// @vitest-environment jsdom
import { act } from "react";

import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";

import { defaultMessages } from "../../messages/default-messages.js";
import { EnoisProvider } from "../../messages/enois-provider.js";
import type { FeaturedProjectCardProps } from "../../types/domain/community-projects/featured-project-card-props.js";

import { FeaturedProjectCard } from "./featured-project-card.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const messages = defaultMessages.featuredProjectCard;
const container = document.createElement("div");
document.body.append(container);
const root = createRoot(container);

afterEach(() => act(() => root.render(null)));

const project = {
  title: "RetroWikiOS",
  summary: "Temas retrô para deixar a Wikipédia com cara de outra época.",
  author: "ana",
  cover: "https://cdn.exemplo/capa.png",
  category: "WEB",
  href: "/projetos/ana/retrowikios",
};

function render(
  props: Partial<FeaturedProjectCardProps> = {},
  resolveMediaUrl?: (url: string | null | undefined) => string | undefined,
) {
  act(() =>
    root.render(
      <EnoisProvider resolveMediaUrl={resolveMediaUrl}>
        <FeaturedProjectCard project={project} projectsHref="/projetos" {...props} />
      </EnoisProvider>,
    ),
  );
}

describe("FeaturedProjectCard", () => {
  it("renders cover, metadata and both real links", () => {
    render();

    expect(container.querySelector("h2")?.textContent).toBe(messages.title);

    const image = container.querySelector("img");
    expect(image?.getAttribute("src")).toBe("https://cdn.exemplo/capa.png");

    const projectLink = container.querySelector<HTMLAnchorElement>(
      'a[href="/projetos/ana/retrowikios"]',
    )!;
    expect(projectLink.textContent).toContain(project.title);
    expect(projectLink.textContent).toContain(project.summary);
    expect(projectLink.textContent).toContain(messages.by("ana"));
    expect(projectLink.textContent).toContain(project.category);
    expect(projectLink.textContent).toContain(messages.open);

    const catalog = container.querySelector<HTMLAnchorElement>('a[href="/projetos"]')!;
    expect(catalog.textContent).toBe(messages.seeAll);
  });

  it("uses the gradient fallback without a cover and when the image breaks", () => {
    render({ project: { ...project, cover: null } });

    expect(container.querySelector("img")).toBeNull();
    const fallback = container.querySelector(".bg-\\[image\\:var\\(--gradient-primary\\)\\]");
    expect(fallback).not.toBeNull();
    expect(fallback?.getAttribute("aria-hidden")).toBe("true");

    render();
    const image = container.querySelector("img")!;
    act(() => {
      image.dispatchEvent(new Event("error"));
    });
    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector(".bg-\\[image\\:var\\(--gradient-primary\\)\\]")).not.toBeNull();
  });

  it("does not show a broken image when the media resolver has no URL", () => {
    render({}, () => undefined);

    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector(".bg-\\[image\\:var\\(--gradient-primary\\)\\]")).not.toBeNull();
  });

  it("renders nothing when there is no eligible project", () => {
    render({ project: null });
    expect(container.innerHTML).toBe("");

    render({ project: null, loading: false, error: false });
    expect(container.innerHTML).toBe("");
  });

  it("shows a status skeleton while loading", () => {
    render({ project: null, loading: true });

    const status = container.querySelector('[role="status"]')!;
    expect(status.getAttribute("aria-label")).toBe(messages.loading);
    expect(status.querySelectorAll(".animate-pulse").length).toBeGreaterThan(0);
    expect(container.textContent).not.toContain(messages.seeAll);
  });

  it("shows a discreet error with an optional retry", () => {
    const onRetry = vi.fn();
    render({ project: null, error: true, onRetry });

    expect(container.textContent).toContain(messages.title);
    expect(container.textContent).toContain(messages.error);
    expect(container.querySelector("a")).toBeNull();

    act(() => {
      [...container.querySelectorAll("button")]
        .find((item) => item.textContent?.trim() === messages.retry)!
        .click();
    });
    expect(onRetry).toHaveBeenCalledOnce();

    render({ project: null, error: true });
    expect([...container.querySelectorAll("button")]).toHaveLength(0);
  });

  it("keeps long titles, summaries and authors constrained inside the card", () => {
    render({
      project: {
        ...project,
        title: "Um projeto com um título bem longo que não pode empurrar a coluna lateral",
        summary: "Resumo ".repeat(60),
        author: "pessoa-com-um-nome-de-usuario-extremamente-comprido",
        category: "CATEGORIA-MUITO-COMPRIDA",
      },
    });

    const title = container.querySelector("h3")!;
    expect(title.className).toContain("line-clamp-2");
    expect(title.className).toContain("break-words");

    const summary = [...container.querySelectorAll("p")].find((item) =>
      item.textContent?.startsWith("Resumo"),
    )!;
    expect(summary.className).toContain("line-clamp-3");
    expect(summary.className).toContain("break-words");

    const author = [...container.querySelectorAll("p")].find((item) =>
      item.textContent?.startsWith(messages.by("pessoa")),
    )!;
    expect(author.className).toContain("truncate");

    expect(container.querySelector(".min-w-0")).not.toBeNull();
  });
});
