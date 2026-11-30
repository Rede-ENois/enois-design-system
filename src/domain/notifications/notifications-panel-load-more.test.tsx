// @vitest-environment jsdom
import { act } from "react";

import { type Root, createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { NotificationData } from "../../types/domain/notifications/notification-data.js";
import type { NotificationsPanelProps } from "../../types/domain/notifications/notifications-panel-props.js";

import { NotificationsPanel } from "./notifications-panel.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

const unread: NotificationData = {
  id: "unread",
  kind: "NEW_REACTION",
  actorId: "u1",
  actorName: "Ana",
  actorAvatar: null,
  actorHref: "/perfil/ana",
  title: "Curtiu seu post",
  body: "",
  timeLabel: "há 2 min",
  read: false,
  href: "/post/1",
  ctaLabel: "",
};

const read: NotificationData = { ...unread, id: "read", read: true, title: "Comentou" };

const render = (extra: Partial<NotificationsPanelProps>) => {
  act(() =>
    root.render(
      <NotificationsPanel
        variant="page"
        notifications={[unread, read]}
        requests={[]}
        requestsLoading={false}
        acceptingActorId={null}
        rejectingActorId={null}
        markAllPending={false}
        onMarkAllRead={() => {}}
        onMarkAsRead={() => {}}
        onAcceptConnection={() => {}}
        onRejectConnection={() => {}}
        onOpenNotification={() => {}}
        onLoadMore={() => {}}
        {...extra}
      />,
    ),
  );
};

const buttons = () => [...document.body.querySelectorAll<HTMLButtonElement>("button")];

const loadMore = () =>
  buttons().filter((element) => element.textContent?.trim() === "Carregar mais");

const openTab = (label: string) => {
  const pill = buttons().find((element) => element.textContent?.trim().startsWith(label));
  if (!pill) throw new Error(`No tab "${label}"`);
  act(() => pill.click());
};

describe("NotificationsPanel load more per tab", () => {
  it("shows the button only in the tab that has more pages (history)", () => {
    render({ hasMoreByTab: { novas: false, historico: true } });

    const inNew = loadMore();
    openTab("Histórico");

    expect(inNew).toHaveLength(0);
    expect(loadMore()).toHaveLength(1);
  });

  it("shows the button only in the tab that has more pages (new)", () => {
    render({ hasMoreByTab: { novas: true, historico: false } });

    const inNew = loadMore();
    openTab("Histórico");

    expect(inNew).toHaveLength(1);
    expect(loadMore()).toHaveLength(0);
  });

  it("tells which tab the click came from, once per click", () => {
    const onLoadMore = vi.fn();
    render({ hasMoreByTab: { novas: true, historico: true }, onLoadMore });

    act(() => loadMore()[0]?.click());
    openTab("Histórico");
    act(() => loadMore()[0]?.click());

    expect(onLoadMore).toHaveBeenCalledTimes(2);
    expect(onLoadMore).toHaveBeenNthCalledWith(1, "novas");
    expect(onLoadMore).toHaveBeenNthCalledWith(2, "historico");
  });

  it("ignores the legacy hasMore when the per tab values are set", () => {
    render({ hasMore: true, hasMoreByTab: { novas: false, historico: false } });

    const inNew = loadMore();
    openTab("Histórico");

    expect(inNew).toHaveLength(0);
    expect(loadMore()).toHaveLength(0);
  });

  it("passes the tab to a legacy consumer that only sets hasMore", () => {
    const onLoadMore = vi.fn();
    render({ hasMore: true, onLoadMore });

    act(() => loadMore()[0]?.click());

    expect(onLoadMore).toHaveBeenCalledTimes(1);
    expect(onLoadMore).toHaveBeenCalledWith("novas");
  });

  it("keeps the button hidden in an empty tab even when it has more pages", () => {
    render({ notifications: [unread], hasMoreByTab: { novas: true, historico: true } });

    const inNew = loadMore();
    openTab("Histórico");

    expect(inNew).toHaveLength(1);
    expect(document.body.textContent).toContain("Nenhum histórico ainda.");
    expect(loadMore()).toHaveLength(0);
  });

  it("never shows the button in the requests tab with the legacy hasMore", () => {
    render({ hasMore: true });

    const inNew = loadMore();
    openTab("Solicitações");

    expect(inNew).toHaveLength(1);
    expect(loadMore()).toHaveLength(0);
  });

  it("never shows the button in the requests tab with every tab value true", () => {
    render({ hasMore: true, hasMoreByTab: { novas: true, historico: true } });

    const inNew = loadMore();
    openTab("Solicitações");

    expect(inNew).toHaveLength(1);
    expect(loadMore()).toHaveLength(0);
  });
});
