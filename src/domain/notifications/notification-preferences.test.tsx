// @vitest-environment jsdom
import { act } from "react";

import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";

import { defaultMessages } from "../../messages/default-messages.js";
import { MessagesContext } from "../../messages/messages-context.js";
import type { NotificationPreferencesProps } from "../../types/domain/notifications/notification-preferences-props.js";

import { NotificationPreferences } from "./notification-preferences.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const container = document.createElement("div");
document.body.append(container);
const root = createRoot(container);

afterEach(() => act(() => root.render(null)));

const values = {
  weeklyDigest: true,
  pushSocial: true,
  pushMessages: false,
  pushGroups: true,
  pushJobs: true,
  pushSystem: true,
  muteReactions: false,
  mutePostComments: false,
};

function render(props: Partial<NotificationPreferencesProps> = {}) {
  act(() =>
    root.render(
      <NotificationPreferences
        values={values}
        onRetry={() => {}}
        onChange={() => {}}
        pushEnabled
        {...props}
      />,
    ),
  );
}

function switchFor(label: string) {
  const labelEl = [...container.querySelectorAll("p")].find((p) => p.textContent === label);
  return container.querySelector<HTMLButtonElement>(`[aria-labelledby="${labelEl?.id}"]`)!;
}

const live = () => container.querySelector("[aria-live]")!;

describe("NotificationPreferences", () => {
  it("supports a complete legacy message context without project copy", () => {
    act(() =>
      root.render(
        <MessagesContext.Provider
          value={{
            ...defaultMessages,
            notificationPreferences: {
              ...defaultMessages.notificationPreferences,
              projectsTitle: undefined,
              communityProjects: undefined,
            },
          }}
        >
          <NotificationPreferences
            values={values}
            onRetry={() => {}}
            onChange={() => {}}
            communityProjects={false}
            onCommunityProjectsChange={() => {}}
            pushEnabled
          />
        </MessagesContext.Provider>,
      ),
    );
    expect(switchFor("Novos projetos da comunidade").getAttribute("aria-checked")).toBe("false");
    expect(container.textContent).toContain("Projetos da comunidade");
  });

  it("offers community project subscriptions only when the consumer supports them", () => {
    render();
    expect(container.textContent).not.toContain("Novos projetos da comunidade");

    const onCommunityProjectsChange = vi.fn();
    render({ communityProjects: false, onCommunityProjectsChange });
    const projects = switchFor("Novos projetos da comunidade");
    expect(projects).not.toBeNull();
    expect(projects.getAttribute("aria-checked")).toBe("false");
    act(() => projects.click());
    expect(onCommunityProjectsChange).toHaveBeenCalledExactlyOnceWith(true);
  });

  it("keeps project subscriptions independent from device push and locks a pending save", () => {
    const onCommunityProjectsChange = vi.fn();
    render({
      communityProjects: true,
      onCommunityProjectsChange,
      communityProjectsPending: true,
      pushEnabled: false,
    });
    const projects = switchFor("Novos projetos da comunidade");
    expect(projects.getAttribute("aria-checked")).toBe("true");
    expect(projects.disabled).toBe(true);
    act(() => projects.click());
    expect(onCommunityProjectsChange).not.toHaveBeenCalled();

    render({ communityProjects: true, onCommunityProjectsChange, pushEnabled: false });
    expect(switchFor("Novos projetos da comunidade").disabled).toBe(false);
    act(() => switchFor("Novos projetos da comunidade").click());
    expect(onCommunityProjectsChange).toHaveBeenCalledExactlyOnceWith(false);
  });

  it("offers favorite community subscriptions only when the consumer supports them (#1282)", () => {
    render();
    expect(container.textContent).not.toContain("Publicações em comunidades favoritas");

    const onFavoriteCommunityPostsChange = vi.fn();
    render({ favoriteCommunityPosts: false, onFavoriteCommunityPostsChange });
    const favorite = switchFor("Publicações em comunidades favoritas");
    expect(favorite).not.toBeNull();
    expect(container.textContent).toContain("Comunidades");
    expect(favorite.getAttribute("aria-checked")).toBe("false");
    act(() => favorite.click());
    expect(onFavoriteCommunityPostsChange).toHaveBeenCalledExactlyOnceWith(true);
  });

  it("locks a pending favorite community save independently of projects", () => {
    const onFavoriteCommunityPostsChange = vi.fn();
    const onCommunityProjectsChange = vi.fn();
    render({
      communityProjects: false,
      onCommunityProjectsChange,
      favoriteCommunityPosts: true,
      onFavoriteCommunityPostsChange,
      favoriteCommunityPostsPending: true,
    });
    const favorite = switchFor("Publicações em comunidades favoritas");
    expect(favorite.getAttribute("aria-checked")).toBe("true");
    expect(favorite.disabled).toBe(true);
    expect(switchFor("Novos projetos da comunidade").disabled).toBe(false);

    render({
      communityProjects: false,
      onCommunityProjectsChange,
      favoriteCommunityPosts: true,
      onFavoriteCommunityPostsChange,
    });
    act(() => switchFor("Publicações em comunidades favoritas").click());
    expect(onFavoriteCommunityPostsChange).toHaveBeenCalledExactlyOnceWith(false);
    expect(onCommunityProjectsChange).not.toHaveBeenCalled();
  });

  it("calls onChange with the key and the flipped value", () => {
    const onChange = vi.fn();
    render({ onChange });

    act(() => switchFor("Mensagens").click());
    act(() => switchFor("Resumo semanal").click());

    expect(onChange).toHaveBeenNthCalledWith(1, "pushMessages", true);
    expect(onChange).toHaveBeenNthCalledWith(2, "weeklyDigest", false);
  });

  it("locks a pending switch and shows the saving indicator", () => {
    const onChange = vi.fn();
    render({ onChange, pending: { pushGroups: true } });

    const groups = switchFor("Grupos, blogs e jogos");
    expect(groups.disabled).toBe(true);
    expect(container.querySelector('[aria-label="Salvando…"]')).not.toBeNull();
    act(() => groups.click());
    expect(onChange).not.toHaveBeenCalled();
  });

  it("announces the save status through aria-live", () => {
    render({ saveStatus: "idle" });
    expect(live().getAttribute("aria-live")).toBe("polite");
    expect(live().textContent).toBe("");

    render({ saveStatus: "saved" });
    expect(live().textContent).toBe("Preferência salva.");

    render({ saveStatus: "error" });
    expect(live().textContent).toBe("Não foi possível salvar. Tente de novo.");
    expect(live().className).not.toContain("sr-only");
  });

  it("explains disabled push and keeps the categories usable", () => {
    const onEnablePush = vi.fn();
    render({ pushEnabled: false, onEnablePush });

    expect(container.textContent).toContain("Os avisos estão desligados neste dispositivo.");
    expect(switchFor("Vagas").disabled).toBe(false);
    const enable = [...container.querySelectorAll("button")].find(
      (b) => b.textContent === "Ligar avisos",
    )!;
    act(() => enable.click());
    expect(onEnablePush).toHaveBeenCalledOnce();
  });

  it("renders the silence section with its own switches, off by default", () => {
    const onChange = vi.fn();
    render({ onChange });

    act(() => switchFor("Não receber avisos de reações").click());

    expect(onChange).toHaveBeenCalledWith("muteReactions", true);
    expect(container.textContent).toContain("Silenciar avisos");
    // Silence off does not block the push categories.
    expect(switchFor("Interações").disabled).toBe(false);
  });

  it("hides the push note when push is on", () => {
    render();
    expect(container.textContent).not.toContain("desligados neste dispositivo");
    expect(container.textContent).toContain("Avisos de segurança e moderação sempre chegam.");
  });

  it("shows a skeleton while loading and a retry when the load fails", () => {
    render({ values: null, loading: true });
    expect(container.querySelector('[role="status"]')?.textContent).toBe(
      "Carregando suas preferências",
    );

    const onRetry = vi.fn();
    render({ values: null, loadError: true, onRetry });
    const retry = container.querySelector("button")!;
    expect(retry.textContent).toBe("Tentar de novo");
    act(() => retry.click());
    expect(onRetry).toHaveBeenCalledOnce();
  });
});
