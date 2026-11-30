// @vitest-environment jsdom
import { act } from "react";

import { type Root, createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AdminSupporterSealAction } from "./admin-supporter-seal-action.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const textos = {
  label: "Registrar apoiador",
  title: "Registrar o selo de apoiador",
  description: "Use quando a doação chegou e o comprovante não foi reconhecido.",
  confirmLabel: "Registrar selo",
  cancelLabel: "Cancelar",
  reasonPlaceholder: "Motivo (mínimo 10 caracteres)",
  reasonTooShort: "O motivo precisa de pelo menos 10 caracteres.",
  alreadyGrantedLabel: "Selo de apoiador já registrado",
};

let root: Root | null = null;
let host: HTMLDivElement;

function botao(rotulo: string) {
  return [...document.querySelectorAll<HTMLButtonElement>("button")].find(
    (item) => item.textContent?.trim() === rotulo,
  );
}

function campo() {
  return document.querySelector<HTMLInputElement>(
    `input[aria-label="${textos.reasonPlaceholder}"]`,
  );
}

async function digitar(valor: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
  await act(async () => {
    setter?.call(campo(), valor);
    campo()?.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

async function montar(props: Partial<Parameters<typeof AdminSupporterSealAction>[0]> = {}) {
  const onGrant = props.onGrant ?? vi.fn(async () => true);
  await act(async () => {
    root?.render(<AdminSupporterSealAction onGrant={onGrant} {...textos} {...props} />);
  });
  return { onGrant };
}

beforeEach(() => {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root?.unmount());
  host.remove();
  root = null;
});

describe("AdminSupporterSealAction", () => {
  it("abre a confirmação, exige motivo de 10 caracteres e entrega o motivo aparado", async () => {
    const { onGrant } = await montar();
    await act(async () => botao(textos.label)?.click());

    expect(document.body.textContent).toContain(textos.title);
    // Sem motivo, o confirmar está desabilitado.
    expect(botao(textos.confirmLabel)?.disabled).toBe(true);

    await digitar("  pix de 25/11 na conta  ");
    expect(botao(textos.confirmLabel)?.disabled).toBe(false);

    await act(async () => botao(textos.confirmLabel)?.click());
    expect(onGrant).toHaveBeenCalledWith("pix de 25/11 na conta");
  });

  it("motivo curto mostra a régua e mantém o confirmar desabilitado", async () => {
    await montar();
    await act(async () => botao(textos.label)?.click());
    await digitar("curto");

    expect(document.body.textContent).toContain(textos.reasonTooShort);
    expect(botao(textos.confirmLabel)?.disabled).toBe(true);
  });

  it("fecha a confirmação mesmo quando o backend recusa e não afirma sucesso", async () => {
    const onGrant = vi.fn(async () => false);
    await montar({ onGrant, error: "Esta conta já é apoiadora por doação confirmada." });
    await act(async () => botao(textos.label)?.click());
    await digitar("comprovante não reconhecido");
    await act(async () => botao(textos.confirmLabel)?.click());

    expect(onGrant).toHaveBeenCalledOnce();
    // O diálogo fechou: o título não está mais na tela.
    expect(document.body.textContent).not.toContain(textos.title);
  });

  it("conta que já tem o selo mostra o estado, sem botão", async () => {
    await montar({ alreadyGranted: true });

    expect(document.body.textContent).toContain(textos.alreadyGrantedLabel);
    expect(botao(textos.label)).toBeUndefined();
  });
});
