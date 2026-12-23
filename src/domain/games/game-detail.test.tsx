// @vitest-environment jsdom
import { act } from "react";

import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { defaultMessages } from "../../messages/default-messages.js";
import type { GameDetailProps } from "../../types/domain/games/game-detail-props.js";

import { GameDetail } from "./game-detail.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const t = defaultMessages.gameDetail;

const game = {
  id: "g1",
  username: "estudio-pixel",
  title: "Corrida no Cerrado",
  description: "Um corredor infinito entre ipês e lobos-guará.",
  cover: null,
  url: "https://jogo.exemplo.com/",
  status: "PUBLISHED",
  genres: ["Ação"],
  languages: ["Português"],
  controls: "Setas",
  requirements: null,
  contentWarnings: null,
  stage: "EARLY_ACCESS",
  distribution: "FREE",
  priceCoins: 0,
  version: "1.2",
  mediaIds: [],
};

let host: HTMLDivElement;
let root: ReturnType<typeof createRoot>;

function base(props: Partial<GameDetailProps> = {}): GameDetailProps {
  return {
    notFound: false,
    game,
    username: "estudio-pixel",
    gamesHref: "#",
    developerHref: "#",
    owned: false,
    favorited: false,
    favoriteDisabled: false,
    onToggleFavorite: () => {},
    onShare: () => {},
    onEdit: () => {},
    onNewUpdate: () => {},
    renderBannerFrame: () => null,
    accountChanged: false,
    player: null,
    spend: null,
    spendPending: false,
    onSpendDismiss: () => {},
    onSpendConfirm: () => {},
    achievement: null,
    achievementPending: false,
    onAchievementDismiss: () => {},
    onAchievementPublish: () => {},
    reviews: null,
    comments: null,
    updates: [],
    ...props,
  };
}

function render(props: Partial<GameDetailProps> = {}) {
  act(() => root.render(<GameDetail {...base(props)} />));
}

const button = (label: string) =>
  [...document.body.querySelectorAll("button")].find((b) => b.textContent?.includes(label));

beforeEach(() => {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  for (const portal of [...document.body.querySelectorAll("[data-radix-portal]")]) portal.remove();
});

describe("GameDetail — vínculo do progresso (#514)", () => {
  it("o pedido de vínculo abre o diálogo de consentimento com o nome do jogo", () => {
    render({ linkPrompt: true });
    const dialog = document.body.querySelector('[role="dialog"]')!;
    expect(dialog).toBeTruthy();
    expect(dialog.textContent).toContain(t.link.title);
    expect(dialog.textContent).toContain(t.link.notice(game.title));
  });

  it("aceitar e recusar chamam os callbacks; pendente desabilita os dois", () => {
    const onLinkAccept = vi.fn();
    const onLinkDismiss = vi.fn();
    render({ linkPrompt: true, onLinkAccept, onLinkDismiss });

    act(() => button(t.link.accept)!.click());
    expect(onLinkAccept).toHaveBeenCalledOnce();

    render({ linkPrompt: true, onLinkAccept, onLinkDismiss, linkPending: true });
    const aceitar = button(t.link.accepting)!;
    expect(aceitar.disabled).toBe(true);
    expect(button(t.link.refuse)!.disabled).toBe(true);
    act(() => button(t.link.refuse)!.click());
    expect(onLinkDismiss).not.toHaveBeenCalled();

    render({ linkPrompt: true, onLinkAccept, onLinkDismiss });
    act(() => button(t.link.refuse)!.click());
    expect(onLinkDismiss).toHaveBeenCalledOnce();
  });

  it("sem linkPrompt o diálogo não aparece", () => {
    render();
    expect(document.body.querySelector('[role="dialog"]')).toBeNull();
  });

  it("sem linkedGames a seção não aparece", () => {
    render();
    expect(host.textContent).not.toContain(t.linkedGames.title);
  });

  it("lista os jogos vinculados e repassa o desvincular de cada um", () => {
    const onUnlinkGame = vi.fn();
    render({
      onUnlinkGame,
      linkedGames: [
        { id: "g1", title: "Corrida no Cerrado", slug: "corrida", cover: null, url: "https://a" },
        { id: "g2", title: "Mina de Ouro", slug: "mina", cover: null, url: "https://b" },
      ],
    });
    expect(host.textContent).toContain(t.linkedGames.title);
    expect(host.textContent).toContain("Corrida no Cerrado");
    expect(host.textContent).toContain("Mina de Ouro");

    act(() => button(t.linkedGames.unlink("Mina de Ouro"))!.click());
    expect(onUnlinkGame).toHaveBeenCalledWith("g2");
  });

  it("mostra carregando, lista vazia e botão ocupado", () => {
    render({ linkedGames: [], linkedGamesLoading: true });
    expect(host.textContent).toContain(t.linkedGames.loading);

    render({ linkedGames: [] });
    expect(host.textContent).toContain(t.linkedGames.empty);

    render({
      linkedGamesBusy: true,
      linkedGames: [
        { id: "g1", title: "Corrida no Cerrado", slug: "corrida", cover: null, url: "https://a" },
      ],
    });
    const desvincular = button(t.linkedGames.unlinking)!;
    expect(desvincular.disabled).toBe(true);
  });
});
