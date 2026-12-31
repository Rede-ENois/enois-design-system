// @vitest-environment jsdom
import { act } from "react";

import { type Root, createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { defaultMessages } from "../../../messages/default-messages.js";
import type { ExperienciasRankingProps } from "../../../types/domain/games/experiencias-ranking-props.js";

import { ExperienciasRanking } from "./experiencias-ranking.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const messages = defaultMessages.experienciasRanking;

let host: HTMLDivElement;
let root: Root;

function baseProps(overrides: Partial<ExperienciasRankingProps> = {}): ExperienciasRankingProps {
  return {
    gameTitle: "Na Mosca",
    entries: [
      { position: 1, username: "ana", name: "Ana Lima", score: 1500 },
      { position: 2, username: "bia", name: "Bia Souza", score: 1200 },
    ],
    loading: false,
    error: false,
    onRetry: vi.fn(),
    ...overrides,
  };
}

const render = (props: ExperienciasRankingProps) =>
  act(() => root.render(<ExperienciasRanking {...props} />));

beforeEach(() => {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

describe("ranking das Experiências", () => {
  it("lista posição, pessoa e placar em ordem", () => {
    render(baseProps());
    expect(host.textContent).toContain(messages.title("Na Mosca"));
    const items = [...host.querySelectorAll("ol li")];
    expect(items).toHaveLength(2);
    expect(items[0]?.textContent).toContain("Ana Lima");
    expect(items[0]?.textContent).toContain("@ana");
    expect(items[0]?.textContent).toContain("1500 pts");
    expect(items[1]?.textContent).toContain("Bia Souza");
    expect(items[1]?.textContent).toContain("1200 pts");
  });

  it("mostra vazio, carregando e erro com tentar de novo", () => {
    render(baseProps({ entries: [] }));
    expect(host.textContent).toContain(messages.empty);
    render(baseProps({ loading: true, entries: [] }));
    expect(host.textContent).toContain(messages.loading);
    const onRetry = vi.fn();
    render(baseProps({ error: true, entries: [], onRetry }));
    expect(host.textContent).toContain(messages.error);
    const retry = [...host.querySelectorAll("button")].find((button) =>
      button.textContent?.includes(messages.retry),
    );
    act(() => retry!.click());
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
