// @vitest-environment jsdom
import { act } from "react";

import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";

import { E2eSetupBanner } from "./e2e-setup-banner.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const container = document.createElement("div");
document.body.append(container);
const root = createRoot(container);

afterEach(() => act(() => root.render(null)));

const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;

function type(input: HTMLInputElement, value: string) {
  act(() => {
    setValue.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

async function submit() {
  await act(async () => {
    container.querySelector("form")!.dispatchEvent(new Event("submit", { bubbles: true }));
  });
}

function openDefine(onDefinePassword: (password: string) => Promise<boolean>) {
  act(() =>
    root.render(
      <E2eSetupBanner
        hasPassword={false}
        onSetupWithPassword={async () => true}
        onDefinePassword={onDefinePassword}
      />,
    ),
  );
  act(() => container.querySelector("button")!.click());
  return [...container.querySelectorAll("input")];
}

describe("E2eSetupBanner", () => {
  it("validates the new password before calling the app", async () => {
    const onDefinePassword = vi.fn(async () => true);
    const [password, confirm] = openDefine(onDefinePassword);

    type(password!, "short");
    await submit();
    expect(container.textContent).toContain("Mínimo de 8 caracteres.");

    type(password!, "longenough");
    type(confirm!, "different1");
    await submit();
    expect(container.textContent).toContain("As senhas não coincidem.");
    expect(onDefinePassword).not.toHaveBeenCalled();
  });

  it("returns to the form with the error when the app reports a failure", async () => {
    const onDefinePassword = vi.fn(async () => false);
    const [password, confirm] = openDefine(onDefinePassword);

    type(password!, "longenough");
    type(confirm!, "longenough");
    await submit();

    expect(onDefinePassword).toHaveBeenCalledWith("longenough");
    expect(container.textContent).toContain("Não foi possível definir a senha. Tente de novo.");
    expect(container.querySelectorAll("input")).toHaveLength(2);
  });
});

describe("E2eSetupBanner: recuperar a senha das mensagens", () => {
  function openPassword(onSetupWithPassword: (password: string) => Promise<boolean>) {
    act(() =>
      root.render(
        <E2eSetupBanner
          hasPassword
          onSetupWithPassword={onSetupWithPassword}
          onDefinePassword={async () => true}
        />,
      ),
    );
    act(() => container.querySelector("button")!.click());
    return container.querySelector("input")!;
  }

  it("hands the login password to the app so it can restore the key", async () => {
    const onSetupWithPassword = vi.fn(async () => true);
    const input = openPassword(onSetupWithPassword);

    type(input, "senha-da-ana");
    await submit();

    expect(onSetupWithPassword).toHaveBeenCalledWith("senha-da-ana");
  });

  it("keeps the field and asks again when the password is wrong", async () => {
    const input = openPassword(async () => false);

    type(input, "errada");
    await submit();

    expect(container.textContent).toContain("Senha incorreta. Confira e tente de novo.");
    expect(container.querySelector("input")).not.toBeNull();
  });
});

function openPasswordForm(
  extra: {
    onResetEncryptionPassword?: (password: string) => Promise<boolean>;
    hasPassword?: boolean;
  } = {},
) {
  act(() =>
    root.render(
      <E2eSetupBanner
        hasPassword={extra.hasPassword ?? true}
        onSetupWithPassword={async () => true}
        onDefinePassword={async () => true}
        onResetEncryptionPassword={extra.onResetEncryptionPassword}
      />,
    ),
  );
  act(() => container.querySelector("button")!.click());
}

describe("E2eSetupBanner: esqueceu a senha das mensagens", () => {
  function findButton(text: string): HTMLButtonElement | null {
    return (
      [...container.querySelectorAll("button")].find(
        (button) => button.textContent?.trim() === text,
      ) ?? null
    );
  }

  function openRedefine(onResetEncryptionPassword: (password: string) => Promise<boolean>) {
    openPasswordForm({ onResetEncryptionPassword });
    act(() => findButton("Esqueceu a senha das mensagens?")!.click());
    return [...container.querySelectorAll("input")];
  }

  it("without the redefine callback the password form offers no way forward", () => {
    openPasswordForm();

    expect(findButton("Esqueceu a senha das mensagens?")).toBeNull();
  });

  it("asks for a new password and confirmation instead of the old one", () => {
    openRedefine(async () => true);

    expect(container.querySelectorAll("input")).toHaveLength(2);
    expect(container.textContent).toContain("Defina uma nova senha para as mensagens");
    expect(container.textContent).toContain("já está protegida");
  });

  it("validates length and confirmation before calling the app", async () => {
    const onResetEncryptionPassword = vi.fn(async () => true);
    const [password, confirm] = openRedefine(onResetEncryptionPassword);

    type(password!, "short");
    await submit();
    expect(container.textContent).toContain("Mínimo de 8 caracteres.");

    type(password!, "novasenha1");
    type(confirm!, "outrasenha1");
    await submit();
    expect(container.textContent).toContain("As senhas não coincidem.");
    expect(onResetEncryptionPassword).not.toHaveBeenCalled();
  });

  it("redefines with the new password and confirms on the banner", async () => {
    const onResetEncryptionPassword = vi.fn(async () => true);
    const [password, confirm] = openRedefine(onResetEncryptionPassword);

    type(password!, "novasenha1");
    type(confirm!, "novasenha1");
    await submit();

    expect(onResetEncryptionPassword).toHaveBeenCalledWith("novasenha1");
    expect(container.textContent).toContain(
      "Senha das mensagens redefinida. As conversas antigas já abrem com ela.",
    );
  });

  it("keeps the redefine form with the error when the app fails", async () => {
    const onResetEncryptionPassword = vi.fn(async () => false);
    const [password, confirm] = openRedefine(onResetEncryptionPassword);

    type(password!, "novasenha1");
    type(confirm!, "novasenha1");
    await submit();

    expect(container.textContent).toContain(
      "Não foi possível redefinir a senha das mensagens. Tente de novo.",
    );
    expect(findButton("Redefinir e proteger")).not.toBeNull();
  });

  it("going back returns to the old password form with the explanation", () => {
    openRedefine(async () => true);

    act(() => findButton("Voltar")!.click());

    expect(container.textContent).toContain("Digite a senha do seu login");
    expect(container.querySelector("[data-e2e-old-forgotten]")?.textContent).toContain(
      "Você está em um aparelho novo",
    );
  });
});
