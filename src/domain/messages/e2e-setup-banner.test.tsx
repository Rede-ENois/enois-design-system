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

  it("presents the step as recovering the messages and says resetting the login password does not open old ones", () => {
    openPasswordForm();

    expect(container.textContent).toContain("Digite a senha do seu login");
    // O aviso de que redefinir não abre as antigas chegou pelo `passwordResetNote` do app.
    expect(container.textContent).toContain(
      "As conversas deste aparelho só abrem com a senha antiga.",
    );
  });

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
    onRequestPasswordReset?: (email: string) => Promise<boolean>;
    hasPassword?: boolean;
  } = {},
) {
  act(() =>
    root.render(
      <E2eSetupBanner
        hasPassword={extra.hasPassword ?? true}
        onSetupWithPassword={async () => true}
        onDefinePassword={async () => true}
        passwordResetNote="As conversas deste aparelho só abrem com a senha antiga."
        onRequestPasswordReset={extra.onRequestPasswordReset}
      />,
    ),
  );
  act(() => container.querySelector("button")!.click());
}

function resetLink(): HTMLButtonElement | null {
  return (
    [...container.querySelectorAll("button")].find(
      (button) => button.textContent?.trim() === "Esqueci minha senha",
    ) ?? null
  );
}

function emailInput(): HTMLInputElement | null {
  return document.querySelector<HTMLInputElement>('[role="dialog"] input[name="email"]');
}

describe("E2eSetupBanner: esqueci minha senha", () => {
  it("without the reset callback the password form offers no way out", () => {
    openPasswordForm();

    expect(container.querySelector("form")).not.toBeNull();
    expect(resetLink()).toBeNull();
  });

  it("asks the app for the reset link with the typed e-mail", async () => {
    const onRequestPasswordReset = vi.fn(async () => true);
    openPasswordForm({ onRequestPasswordReset });

    expect(container.textContent).toContain(
      "As conversas deste aparelho só abrem com a senha antiga.",
    );
    expect(resetLink()).not.toBeNull();
    act(() => resetLink()!.click());
    type(emailInput()!, "alguem@exemplo.com");
    await act(async () => {
      document
        .querySelector('[role="dialog"] form')!
        .dispatchEvent(new Event("submit", { bubbles: true }));
    });

    expect(onRequestPasswordReset).toHaveBeenCalledWith("alguem@exemplo.com");
    expect(document.body.textContent).toContain("Se houver uma conta com esse e-mail");
  });

  it("keeps the reset form open with an error when the app fails", async () => {
    const onRequestPasswordReset = vi.fn(async () => false);
    openPasswordForm({ onRequestPasswordReset });

    act(() => resetLink()!.click());
    type(emailInput()!, "alguem@exemplo.com");
    await act(async () => {
      document
        .querySelector('[role="dialog"] form')!
        .dispatchEvent(new Event("submit", { bubbles: true }));
    });

    expect(onRequestPasswordReset).toHaveBeenCalledTimes(1);
    expect(document.body.textContent).not.toContain("Se houver uma conta com esse e-mail");
    expect(document.body.textContent).toContain("Não foi possível enviar o link. Tente de novo.");
  });
});
