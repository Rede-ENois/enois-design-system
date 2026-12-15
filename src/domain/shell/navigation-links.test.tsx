// @vitest-environment jsdom
import { act } from "react";

import { Bookmark, Calendar, Compass, Home, MessageCircle } from "lucide-react";
import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";

import { NavigationLinks } from "./navigation-links.js";

const html = (collapsed = false) =>
  renderToStaticMarkup(
    <NavigationLinks
      collapsed={collapsed}
      items={[
        { href: "/feed", label: "Início", icon: Home, active: true },
        {
          href: "/mensagens",
          label: "Mensagens",
          icon: MessageCircle,
          active: false,
          signal: { kind: "messages", count: 3 },
        },
        { href: "/salvos", label: "Salvos", icon: Bookmark, active: false },
        {
          href: "/comunidades",
          label: "Comunidades",
          icon: Compass,
          active: false,
          section: "community",
          signal: { kind: "new" },
        },
        {
          href: "/eventos",
          label: "Eventos",
          icon: Calendar,
          active: false,
          section: "community",
          signal: { kind: "today" },
        },
      ]}
      myCommunities={[
        { id: "c1", name: "Bancos de Dados", href: "/c/1", color: "#0f766e", hasNews: true },
      ]}
      favoriteCommunities={[]}
    />,
  );

describe("NavigationLinks", () => {
  it("groups entries under their section heading", () => {
    const markup = html();

    expect(markup).toContain(">Comunidade<");
    expect(markup.indexOf("Salvos")).toBeLessThan(markup.indexOf(">Comunidade<"));
    expect(markup.indexOf(">Comunidade<")).toBeLessThan(markup.indexOf("Eventos"));
  });

  it("shows each entry's signal and leaves entries without news quiet", () => {
    const markup = html();

    expect(markup).toContain("3 mensagens não lidas");
    expect(markup).toContain("Tem novidade");
    expect(markup).toContain(">hoje<");
    expect(markup.match(/aria-label="Tem novidade"/g)).toHaveLength(2);
  });

  it("marks the current page and draws communities as colored tables", () => {
    const markup = html();

    expect(markup).toContain('aria-current="page"');
    expect(markup).toContain("rounded-[34%]");
    expect(markup).toContain(">BD<");
  });

  it("draws community avatar image previews when available and falls back to initials", () => {
    const markup = renderToStaticMarkup(
      <NavigationLinks
        items={[]}
        myCommunities={[
          {
            id: "c1",
            name: "Nós axolotes",
            href: "/c/1",
            avatar: "https://example.com/axolote.png",
          },
          { id: "c2", name: "Bancos de Dados", href: "/c/2" },
        ]}
        favoriteCommunities={[]}
      />,
    );

    expect(markup).toContain('src="https://example.com/axolote.png"');
    expect(markup).toContain(">BD<");
  });

  it("cada seção de comunidades recolhe a própria lista e mantém o cabeçalho com a contagem (#513)", async () => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);

    try {
      await act(async () =>
        root.render(
          <NavigationLinks
            items={[]}
            myCommunities={[
              { id: "c1", name: "Bancos de Dados", href: "/c/1" },
              { id: "c2", name: "Nós axolotes", href: "/c/2" },
            ]}
            favoriteCommunities={[{ id: "f1", name: "É nois devs", href: "/c/3" }]}
          />,
        ),
      );

      const toggle = (label: string) =>
        host.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`);
      const visible = () => host.textContent ?? "";

      expect(visible()).toContain("Bancos de Dados");
      expect(visible()).toContain("É nois devs");
      expect(toggle("Suas comunidades: recolher")?.getAttribute("aria-expanded")).toBe("true");

      await act(async () => toggle("Suas comunidades: recolher")!.click());

      expect(visible()).not.toContain("Bancos de Dados");
      // A seção recolhida continua no menu, com o número de comunidades no botão.
      expect(visible()).toContain("Suas comunidades");
      expect(toggle("Suas comunidades (2): mostrar")).not.toBeNull();
      // Recolher uma seção não mexe na outra.
      expect(visible()).toContain("É nois devs");

      await act(async () => toggle("Suas comunidades (2): mostrar")!.click());

      expect(visible()).toContain("Bancos de Dados");
    } finally {
      await act(async () => root.unmount());
      host.remove();
    }
  });

  it("keeps the signal on the icon when the rail is collapsed", () => {
    const markup = html(true);

    expect(markup).toContain("3 mensagens não lidas");
    expect(markup).not.toContain("Suas comunidades");
  });
});
