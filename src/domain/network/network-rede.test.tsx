// @vitest-environment jsdom
import { act } from "react";

import { type Root, createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { NetworkRedeUser } from "../../types/domain/network/network-rede-user.js";

import {
  RedeConnectionsSection,
  RedeLayout,
  RedeStats,
  RedeSuggestionsSection,
} from "./network-rede.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function makeUser(index: number, overrides: Partial<NetworkRedeUser> = {}): NetworkRedeUser {
  const padded = String(index).padStart(2, "0");
  return {
    id: `user-${padded}`,
    username: `conexao${padded}`,
    name: `Conexão ${padded}`,
    headline: `Cabeçalho ${padded}`,
    avatar: null,
    ...overrides,
  };
}

const connections: NetworkRedeUser[] = [
  makeUser(1, { name: "Ana Souza", username: "anasouza" }),
  makeUser(2, { name: "João Pereira", username: "joaop" }),
  makeUser(3, { name: "Maria Lima", username: "maria.lima" }),
  ...Array.from({ length: 27 }, (_, index) => makeUser(index + 4)),
];

describe("RedeConnectionsSection", () => {
  let root: Root;
  let host: HTMLDivElement;

  beforeEach(() => {
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    host.remove();
  });

  async function render(props: Partial<Parameters<typeof RedeConnectionsSection>[0]> = {}) {
    const onRemove = props.onRemove ?? vi.fn();
    await act(async () =>
      root.render(
        <RedeConnectionsSection connections={connections} onRemove={onRemove} {...props} />,
      ),
    );
    return onRemove;
  }

  const cards = () => [...host.querySelectorAll("article")];
  const button = (label: string): HTMLButtonElement | undefined =>
    [...host.querySelectorAll<HTMLButtonElement>("button")].find((element) =>
      element.textContent?.includes(label),
    );

  async function type(value: string) {
    const input = host.querySelector<HTMLInputElement>("input[type=search]");
    expect(input).toBeTruthy();
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
    await act(async () => {
      setter?.call(input, value);
      input?.dispatchEvent(new Event("input", { bubbles: true }));
    });
  }

  it("desenha só a primeira leva de conexões e carrega o resto sob pedido", async () => {
    await render();
    expect(host.textContent).toContain("Suas conexões (30)");
    expect(cards()).toHaveLength(24);
    expect(host.textContent).toContain("Mostrando 24 de 30");
    expect(host.textContent).not.toContain("Conexão 30");

    await act(async () => button("Carregar mais conexões")!.click());
    expect(cards()).toHaveLength(30);
    expect(host.textContent).toContain("Conexão 30");
    expect(button("Carregar mais conexões")).toBeUndefined();
  });

  it("busca por nome ou @usuário sem contar caixa nem acento", async () => {
    await render();
    await type("JOAO");
    expect(cards()).toHaveLength(1);
    expect(host.textContent).toContain("João Pereira");
    expect(host.textContent).toContain("1 conexão encontrada");
    expect(button("Carregar mais conexões")).toBeUndefined();

    await type("@maria.lima");
    expect(cards()).toHaveLength(1);
    expect(host.textContent).toContain("Maria Lima");

    await type("souza");
    expect(cards()).toHaveLength(1);
    expect(host.textContent).toContain("Ana Souza");
  });

  it("termo sem resultado mostra o vazio e voltar a página reinicia a leva", async () => {
    await render();
    await type("zzz");
    expect(cards()).toHaveLength(0);
    expect(host.textContent).toContain("Nenhuma conexão encontrada");

    await type("conexao");
    expect(cards()).toHaveLength(24);
    await act(async () => button("Carregar mais conexões")!.click());
    expect(cards()).toHaveLength(27);
    await type("zzz");
    expect(cards()).toHaveLength(0);
    await type("conexao");
    expect(cards()).toHaveLength(27);
  });

  it("remover entrega a pessoa clicada e o card liga para o perfil por padrão", async () => {
    const onRemove = await render();
    const first = host.querySelector("article a[href^='/perfil/']");
    expect(first?.getAttribute("href")).toBe("/perfil/anasouza");
    await act(async () =>
      [...host.querySelectorAll<HTMLButtonElement>("button")]
        .find((element) => element.textContent?.includes("Remover"))!
        .click(),
    );
    expect(onRemove).toHaveBeenCalledWith(expect.objectContaining({ id: "user-01" }));
  });

  it("sem conexões mostra o estado vazio e não oferece busca", async () => {
    await act(async () =>
      root.render(<RedeConnectionsSection connections={[]} onRemove={vi.fn()} />),
    );
    expect(host.textContent).toContain("Você ainda não tem conexões");
    expect(host.querySelector("input[type=search]")).toBeNull();
  });

  it("renderProfile troca o link padrão pelo slot do app", async () => {
    await act(async () =>
      root.render(
        <RedeConnectionsSection
          connections={connections.slice(0, 1)}
          onRemove={vi.fn()}
          renderProfile={(user, content, part) => (
            <span data-slot={`${part}:${user.id}`}>{content}</span>
          )}
        />,
      ),
    );
    expect(host.querySelector("[data-slot='avatar:user-01']")).toBeTruthy();
    expect(host.querySelector("[data-slot='name:user-01']")).toBeTruthy();
    expect(host.querySelector("a[href^='/perfil/']")).toBeNull();
  });
});

describe("RedeSuggestionsSection", () => {
  let root: Root;
  let host: HTMLDivElement;

  beforeEach(() => {
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    host.remove();
  });

  const button = (label: string): HTMLButtonElement | undefined =>
    [...host.querySelectorAll<HTMLButtonElement>("button")].find((element) =>
      element.textContent?.includes(label),
    );

  it("mostra sugestões com conexões em comum e envia o convite pelo id", async () => {
    const onInvite = vi.fn();
    const suggestions = [
      makeUser(1, { name: "Ana Souza", username: "anasouza", mutualConnections: 4 }),
      makeUser(2, { name: "Bia", username: "bia", mutualConnections: null }),
    ];
    await act(async () =>
      root.render(
        <RedeSuggestionsSection
          suggestions={suggestions}
          loading={false}
          inviteStates={{}}
          onInvite={onInvite}
        />,
      ),
    );
    expect(host.textContent).toContain("Pessoas que você pode conhecer");
    expect(host.textContent).toContain("4 conexões em comum");
    expect(host.textContent).toContain("Bia");
    await act(async () => button("Conectar")!.click());
    expect(onInvite).toHaveBeenCalledWith("user-01");
  });

  it("marca enviado, enviando e falha sem oferecer convite de novo", async () => {
    const suggestions = [
      makeUser(1, { name: "Ana" }),
      makeUser(2, { name: "Bia" }),
      makeUser(3, { name: "Caio" }),
    ];
    await act(async () =>
      root.render(
        <RedeSuggestionsSection
          suggestions={suggestions}
          loading={false}
          inviteStates={{
            "user-01": "sent",
            "user-02": "sending",
            "user-03": "failed",
          }}
          onInvite={vi.fn()}
        />,
      ),
    );
    expect(host.textContent).toContain("Convite enviado");
    expect(host.textContent).toContain("Não deu certo. Tente de novo.");
    const buttons = [...host.querySelectorAll<HTMLButtonElement>("article button")];
    expect(buttons[0]?.disabled).toBe(true);
    expect(buttons[0]?.textContent).toContain("Convite enviado");
    expect(buttons[1]?.disabled).toBe(true);
    expect(buttons[2]?.disabled).toBe(false);
  });

  it("carregando não desenha sugestões e vazio explica", async () => {
    await act(async () =>
      root.render(
        <RedeSuggestionsSection
          suggestions={[makeUser(1)]}
          loading={true}
          inviteStates={{}}
          onInvite={vi.fn()}
        />,
      ),
    );
    expect(host.querySelectorAll("article")).toHaveLength(0);

    await act(async () =>
      root.render(
        <RedeSuggestionsSection
          suggestions={[]}
          loading={false}
          inviteStates={{}}
          onInvite={vi.fn()}
        />,
      ),
    );
    expect(host.textContent).toContain("Nenhuma sugestão por agora");
  });
});

describe("RedeStats e RedeLayout", () => {
  it("destaca convites pendentes e envolve o conteúdo no layout", () => {
    const host = document.createElement("div");
    const root = createRoot(host);
    act(() =>
      root.render(
        <RedeLayout>
          <RedeStats connections={3} pendingRequests={2} />
        </RedeLayout>,
      ),
    );
    expect(host.textContent).toContain("Conexões");
    expect(host.textContent).toContain("3");
    expect(host.textContent).toContain("Convites");
    expect(host.textContent).toContain("2");
    expect(host.querySelector(".bg-primary-soft")).toBeTruthy();
    act(() => root.unmount());
  });
});
