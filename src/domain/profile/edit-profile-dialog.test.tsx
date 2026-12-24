// @vitest-environment jsdom
import { act } from "react";

import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it } from "vitest";

import { EditProfileDialog } from "./edit-profile-dialog.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const container = document.createElement("div");
document.body.append(container);
const root = createRoot(container);

afterEach(() => act(() => root.render(null)));

const render = (onUploadBadge: (file: File) => Promise<string>) =>
  act(() =>
    root.render(
      <EditProfileDialog
        profile={{ username: "ana", name: "Ana", openToWork: false, isMentor: false }}
        open
        onOpenChange={() => undefined}
        tab="info"
        onTabChange={() => undefined}
        onSave={async () => null}
        onUploadBadge={onUploadBadge}
        badgeKits={[]}
        experiences={[]}
        education={[]}
        certifications={[]}
        listPending={{ experiences: false, education: false, certifications: false }}
        onCreateItem={async () => undefined}
        onUpdateItem={async () => undefined}
        onDeleteItem={() => undefined}
      >
        <button type="button">Editar perfil</button>
      </EditProfileDialog>,
    ),
  );

const pickBadge = async () => {
  const input = document.body.querySelector<HTMLInputElement>('input[type="file"]')!;
  Object.defineProperty(input, "files", {
    configurable: true,
    value: [new File(["x"], "badge.png", { type: "image/png" })],
  });
  await act(async () => {
    input.dispatchEvent(new Event("change", { bubbles: true }));
  });
};

describe("EditProfileDialog order in the info tab", () => {
  // No celular "Sou recrutador" é a mais longa das chaves e estourava a largura: ela vai para o fim,
  // logo abaixo do ranking, e no desktop fica no fim da linha. `order` só vale entre irmãos flex: é a
  // metade estrutural que este teste garante.
  it("puts the four switches in one wrapping row, with the recruiter one after the ranking", async () => {
    await render(async () => "x");

    const labelOf = (text: string) =>
      [...document.body.querySelectorAll("label")].find((label) =>
        label.textContent?.startsWith(text),
      )!;
    const row = labelOf("Aberto a oportunidades").parentElement!;
    const ranking = labelOf("Mostrar o ranking");
    const recruiter = labelOf("Sou recrutador");

    expect(row.className).toContain("flex");
    expect(row.className).toContain("flex-wrap");
    expect(labelOf("Mentor disponível").parentElement).toBe(row);
    expect(ranking.parentElement).toBe(row);
    expect(recruiter.parentElement).toBe(row);

    // Ordem de DOM: no desktop é a da linha (recrutador depois do ranking).
    expect(ranking.nextElementSibling).toBe(recruiter);
    // No celular o recrutador vai para o fim e ocupa a linha inteira.
    expect(ranking.className).toContain("order-first");
    expect(recruiter.className).toContain("order-last");
    expect(recruiter.className).toContain("basis-full");
    expect(recruiter.className).toContain("md:order-none");
    expect(recruiter.className).toContain("md:basis-auto");
  });
});

describe("EditProfileDialog badge upload", () => {
  it("shows why the upload was refused", async () => {
    await render(() => Promise.reject(new Error("Este tipo de arquivo não é aceito aqui.")));
    await pickBadge();
    expect(document.body.textContent).toContain("Este tipo de arquivo não é aceito aqui.");
  });

  it("falls back to the generic text when there is no reason to show", async () => {
    await render(() => Promise.reject("boom"));
    await pickBadge();
    expect(document.body.textContent).toContain("Não foi possível enviar a imagem");
  });
});

describe("EditProfileDialog rolagem no celular (#1453)", () => {
  // A barra do diálogo rolava o conteúdo inteiro, cabeçalho junto, e no celular aparecia uma
  // segunda barra dentro do diálogo. Agora o diálogo fica preso (sem rolagem própria) e só o
  // corpo rola; o cabeçalho continua parado.
  it("prende o diálogo e deixa a rolagem só no corpo do formulário", async () => {
    await render(async () => "x");

    const dialog = document.body.querySelector<HTMLElement>('[role="dialog"]')!;
    expect(dialog.className).toContain("overflow-hidden");
    expect(dialog.className).not.toContain("overflow-y-auto");

    const header = dialog.querySelector<HTMLElement>("h2")!.closest("div")!.parentElement!;
    expect(header.className).toContain("sticky");

    const body = Array.from(dialog.querySelectorAll<HTMLElement>("div")).find((element) =>
      element.className.includes("overflow-y-auto"),
    );
    expect(body, "o corpo do formulário deveria ser o que rola").toBeTruthy();
    expect(header.contains(body!)).toBe(false);
  });
});

describe("EditProfileDialog abas no celular", () => {
  // As quatro abas não cabem numa linha de celular: com `overflow-x-auto` a última ("Certificações")
  // ficava escondida e a pessoa não sabia que existia. A barra agora quebra em linhas.
  it("quebra a barra de abas em vez de esconder uma aba na rolagem horizontal", async () => {
    await render(async () => "x");

    const dialog = document.body.querySelector<HTMLElement>('[role="dialog"]')!;
    const buttons = [...dialog.querySelectorAll("button")];
    const infoTab = buttons.find((button) => button.textContent === "Informações")!;
    const tabsBar = infoTab.parentElement!;

    expect(tabsBar.className).toContain("flex-wrap");
    expect(tabsBar.className).not.toContain("overflow-x-auto");
    expect(buttons.some((button) => button.textContent === "Certificações")).toBe(true);
    expect(infoTab.getAttribute("aria-pressed")).toBe("true");
  });
});
