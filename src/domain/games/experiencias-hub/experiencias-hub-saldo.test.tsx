// @vitest-environment jsdom
import { act } from "react";

import { type Root, createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { defaultMessages } from "../../../messages/default-messages.js";
import type { ExperienciasHubProps } from "../../../types/domain/games/experiencias-hub-props.js";

import { ExperienciasHub } from "./experiencias-hub.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const messages = defaultMessages.experienciasHub;

const ITEMS: ExperienciasHubProps["items"] = [
  {
    id: "eco",
    title: "Eco",
    category: "Memória",
    tagline: "Repita a sequência",
    description: "Simon de 4 pads.",
    href: "/experiencias/eco",
    tone: "memory",
    bestScore: 0,
  },
];

let host: HTMLDivElement;
let root: Root;

function render(props: ExperienciasHubProps) {
  act(() => root.render(<ExperienciasHub {...props} />));
}

beforeEach(() => {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

describe("hub de Experiências — saldo de faíscas", () => {
  it("mostra o saldo como link para a carteira", () => {
    render({ items: ITEMS, balanceLabel: "12 faíscas 345 fagulhas", balanceHref: "/carteira" });
    const balance = host.querySelector('[data-testid="experiencias-balance"]');
    expect(balance?.getAttribute("href")).toBe("/carteira");
    expect(balance?.textContent).toContain(messages.balanceTitle);
    expect(balance?.textContent).toContain("12 faíscas 345 fagulhas");
    expect(balance?.textContent).toContain(messages.balanceOpen);
  });

  it("mostra o saldo sem link quando não há href e omite quando não há saldo", () => {
    render({ items: ITEMS, balanceLabel: "5 faíscas" });
    const balance = host.querySelector('[data-testid="experiencias-balance"]');
    expect(balance?.tagName).toBe("SPAN");
    expect(balance?.getAttribute("href")).toBeNull();
    expect(balance?.textContent).toContain("5 faíscas");

    render({ items: ITEMS });
    expect(host.querySelector('[data-testid="experiencias-balance"]')).toBeNull();
    expect(host.textContent).not.toContain(messages.balanceTitle);
  });
});
