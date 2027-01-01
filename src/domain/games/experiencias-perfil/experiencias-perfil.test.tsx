// @vitest-environment jsdom
import { act } from "react";

import { type Root, createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { defaultMessages } from "../../../messages/default-messages.js";
import type { ExperienciasPerfilProps } from "../../../types/domain/games/experiencias-perfil-props.js";

import { ExperienciasPerfil } from "./experiencias-perfil.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const messages = defaultMessages.experienciasPerfil;

let host: HTMLDivElement;
let root: Root;

function baseProps(overrides: Partial<ExperienciasPerfilProps> = {}): ExperienciasPerfilProps {
  return {
    gameTitle: "Anzol",
    authenticated: true,
    loading: false,
    error: false,
    onRetry: vi.fn(),
    loginHref: "/entrar",
    streakDays: 4,
    longestStreak: 9,
    playedToday: true,
    bestScore: 900,
    rank: 2,
    ...overrides,
  };
}

const render = (props: ExperienciasPerfilProps) =>
  act(() => root.render(<ExperienciasPerfil {...props} />));

beforeEach(() => {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

describe("perfil das Experiências", () => {
  it("mostra sequência, recorde e posição pessoal do jogo", () => {
    render(baseProps());
    expect(host.textContent).toContain(messages.title);
    expect(host.textContent).toContain("4 dias seguidos");
    expect(host.textContent).toContain("Recorde: 9 dias");
    expect(host.textContent).toContain("Hoje já conta");
    expect(host.textContent).toContain("Anzol: 900 pts · 2º no ranking");
    expect(
      host
        .querySelector('[data-testid="experiencias-perfil-today"]')
        ?.getAttribute("data-played-today"),
    ).toBe("true");
  });

  it("mostra carregando, erro com retry, login e ausência de recorde", () => {
    render(baseProps({ loading: true }));
    expect(host.textContent).toContain(messages.loading);
    const onRetry = vi.fn();
    render(baseProps({ error: true, onRetry }));
    expect(host.textContent).toContain(messages.error);
    const retry = [...host.querySelectorAll("button")].find((button) =>
      button.textContent?.includes(messages.retry),
    );
    act(() => retry!.click());
    expect(onRetry).toHaveBeenCalledTimes(1);

    render(baseProps({ authenticated: false }));
    expect(host.textContent).toContain(messages.login);
    expect(host.querySelector('a[href="/entrar"]')?.textContent).toContain(messages.loginAction);

    render(baseProps({ bestScore: 0, rank: 0, playedToday: false, streakDays: 0 }));
    expect(host.textContent).toContain("0 dias seguidos");
    expect(host.textContent).toContain(messages.playToday);
    expect(host.textContent).toContain(messages.noBest("Anzol"));
    expect(
      host
        .querySelector('[data-testid="experiencias-perfil-today"]')
        ?.getAttribute("data-played-today"),
    ).toBe("false");
  });
});
