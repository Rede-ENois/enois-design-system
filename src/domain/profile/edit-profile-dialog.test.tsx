// @vitest-environment jsdom
import { act } from "react";

import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it } from "vitest";

import type { EditProfileDialogProps } from "../../types/domain/profile/edit-profile-dialog-props.js";
import type { EditProfileTab } from "../../types/domain/profile/edit-profile-tab.js";

import { EditProfileDialog } from "./edit-profile-dialog.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const container = document.createElement("div");
document.body.append(container);
const root = createRoot(container);

afterEach(() => act(() => root.render(null)));

// Com `onTabChange` o diálogo fica controlado de verdade: a tira de abas só muda de aba quando o
// dono (o app) devolve a aba nova, que é como ele funciona na tela.
const render = ({
  onUploadBadge = async () => "x",
  tab = "info",
  onTabChange = () => undefined,
}: Partial<Pick<EditProfileDialogProps, "onUploadBadge" | "tab" | "onTabChange">> = {}) =>
  act(() =>
    root.render(
      <EditProfileDialog
        profile={{ username: "ana", name: "Ana", openToWork: false, isMentor: false }}
        open
        onOpenChange={() => undefined}
        tab={tab}
        onTabChange={onTabChange}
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

/**
 * Diálogo com a aba controlada por um estado de verdade, como o app faz: cada pedido de troca vai
 * para `changes` e, aceito, o diálogo re-renderiza já na aba nova.
 */
const renderControlled = async (changes: EditProfileTab[] = []) => {
  let current: EditProfileTab = "info";
  const rerender = (next: EditProfileTab) =>
    act(() => {
      current = next;
      root.render(
        <EditProfileDialog
          profile={{ username: "ana", name: "Ana", openToWork: false, isMentor: false }}
          open
          onOpenChange={() => undefined}
          tab={current}
          onTabChange={(chosen) => {
            changes.push(chosen);
            rerender(chosen);
          }}
          onSave={async () => null}
          onUploadBadge={async () => "x"}
          badgeKits={[]}
          experiences={[]}
          education={[]}
          certifications={[]}
          listPending={{ experiences: false, education: false, certifications: false }}
          onCreateItem={async () => undefined}
          onUpdateItem={async () => undefined}
          onDeleteItem={() => undefined}
        />,
      );
    });

  await rerender("info");
};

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
    await render();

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
    await render({
      onUploadBadge: () => Promise.reject(new Error("Este tipo de arquivo não é aceito aqui.")),
    });
    await pickBadge();
    expect(document.body.textContent).toContain("Este tipo de arquivo não é aceito aqui.");
  });

  it("falls back to the generic text when there is no reason to show", async () => {
    await render({ onUploadBadge: () => Promise.reject("boom") });
    await pickBadge();
    expect(document.body.textContent).toContain("Não foi possível enviar a imagem");
  });
});

describe("EditProfileDialog rolagem no celular (#1453)", () => {
  // A barra do diálogo rolava o conteúdo inteiro, cabeçalho junto, e no celular aparecia uma
  // segunda barra dentro do diálogo. Agora o diálogo fica preso (sem rolagem própria) e só o
  // corpo rola; o cabeçalho continua parado.
  it("prende o diálogo e deixa a rolagem só no corpo do formulário", async () => {
    await render();

    const dialog = document.body.querySelector<HTMLElement>('[role="dialog"]')!;
    expect(dialog.className).toContain("overflow-hidden");
    expect(dialog.className).not.toContain("overflow-y-auto");

    const header = dialog.querySelector<HTMLElement>("h2")!.closest("div")!.parentElement!;
    expect(header.className).toContain("shrink-0");

    const body = Array.from(dialog.querySelectorAll<HTMLElement>("div")).find((element) =>
      element.className.includes("overflow-y-auto"),
    );
    expect(body, "o corpo do formulário deveria ser o que rola").toBeTruthy();
    expect(header.contains(body!)).toBe(false);
  });

  // A causa do corte: o diálogo era um grid de uma linha `auto`, então o corpo com overflow-y-auto
  // crescia até a altura do conteúdo inteiro e nada rolava. Para o overflow-y-auto funcionar de
  // fato, o diálogo precisa ser uma coluna flex presa na altura máxima e o corpo precisa poder
  // encolher (`min-h-0 flex-1`) entre o cabeçalho e a borda de baixo.
  it("é uma coluna flex com o corpo flexível entre o cabeçalho fixo e o fim do diálogo", async () => {
    await render();

    const dialog = document.body.querySelector<HTMLElement>('[role="dialog"]')!;
    expect(dialog.className).toContain("flex");
    expect(dialog.className).toContain("flex-col");
    expect(dialog.className).toContain("overflow-hidden");
    expect(dialog.className).toContain("max-h-[100dvh]");
    expect(dialog.className).toContain("sm:max-h-[90dvh]");
    // O header do DialogContent não é mais um grid item: os `gap-4` padrão do grid não podem abrir
    // uma faixa entre o cabeçalho e o corpo.
    expect(dialog.className).toContain("gap-0");

    const body = dialog.querySelector<HTMLElement>('[role="tabpanel"]')!;
    expect(body.className).toContain("min-h-0");
    expect(body.className).toContain("flex-1");
    expect(body.className).toContain("overflow-y-auto");
    // A barra de rolagem só aparece quando o corpo está em foco/interação, como nas outras áreas
    // que rolam no DS (sidebar, tiras de abas): no desktop ela some do repouso.
    expect(body.className).toContain("scrollbar-on-hover");

    // O corpo é o último filho: nada abaixo dele (um rodapé) estouraria a altura calculada.
    expect(body).toBe(dialog.lastElementChild);
  });
});

describe("EditProfileDialog abas no celular", () => {
  // As quatro abas não cabem numa linha de celular: com `overflow-x-auto` a última ("Certificações")
  // ficava escondida e a pessoa não sabia que existia. A barra agora quebra em linhas.
  it("quebra a barra de abas em vez de esconder uma aba na rolagem horizontal", async () => {
    await render();

    const dialog = document.body.querySelector<HTMLElement>('[role="dialog"]')!;
    const buttons = [...dialog.querySelectorAll("button")];
    const infoTab = buttons.find((button) => button.textContent === "Informações")!;
    const tabsBar = infoTab.parentElement!;

    expect(tabsBar.className).toContain("flex-wrap");
    expect(tabsBar.className).not.toContain("overflow-x-auto");
    expect(buttons.some((button) => button.textContent === "Certificações")).toBe(true);
    expect(infoTab.getAttribute("aria-selected")).toBe("true");
  });
});

describe("EditProfileDialog navegação entre as abas", () => {
  const tabOf = (label: string) =>
    [...document.body.querySelectorAll<HTMLButtonElement>('[role="tab"]')].find(
      (button) => button.textContent === label,
    )!;

  it("expõe a tira como tablist com um tab selecionado e o corpo como tabpanel apontando para ele", async () => {
    await render();

    const list = document.body.querySelector<HTMLElement>('[role="tablist"]')!;
    expect(list.getAttribute("aria-label")).toBe("Seções do perfil");

    const tabs = [...list.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
    expect(tabs.map((tab) => tab.textContent)).toEqual([
      "Informações",
      "Experiências",
      "Educação",
      "Certificações",
    ]);
    expect(tabs.filter((tab) => tab.getAttribute("aria-selected") === "true")).toHaveLength(1);

    const panel = document.body.querySelector<HTMLElement>('[role="tabpanel"]')!;
    expect(panel.id).toBe(tabs[0].getAttribute("aria-controls"));
    expect(panel.getAttribute("aria-labelledby")).toBe(tabs[0].id);
    // Só o tab ativo está na ordem de tabulação; os outros se alcançam pelas setas.
    expect(tabs.map((tab) => tab.tabIndex)).toEqual([0, -1, -1, -1]);
  });

  it("troca de aba e devolve a leitura ao topo do corpo", async () => {
    const changes: EditProfileTab[] = [];
    await render({ onTabChange: (next) => changes.push(next) });

    const body = document.body.querySelector<HTMLElement>('[role="tabpanel"]')!;
    body.scrollTop = 600;
    await act(async () => {
      tabOf("Experiências").click();
    });

    expect(changes).toEqual(["experiences"]);
    expect(body.scrollTop).toBe(0);
  });

  it("clicar na aba já aberta não avisa o dono nem mexe na rolagem", async () => {
    const changes: EditProfileTab[] = [];
    await render({ onTabChange: (next) => changes.push(next) });

    const body = document.body.querySelector<HTMLElement>('[role="tabpanel"]')!;
    body.scrollTop = 250;
    await act(async () => {
      tabOf("Informações").click();
    });

    expect(changes).toEqual([]);
    expect(body.scrollTop).toBe(250);
  });

  it("setas, Home e End trocam de aba e levam o foco junto", async () => {
    const changes: EditProfileTab[] = [];
    await renderControlled(changes);

    const press = async (label: string, key: string) => {
      const tab = tabOf(label);
      tab.focus();
      await act(async () => {
        tab.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
      });
    };

    await press("Informações", "ArrowRight");
    expect(changes.at(-1)).toBe("experiences");
    expect(document.activeElement).toBe(tabOf("Experiências"));

    await press("Experiências", "ArrowLeft");
    expect(changes.at(-1)).toBe("info");
    expect(document.activeElement).toBe(tabOf("Informações"));

    await press("Informações", "End");
    expect(changes.at(-1)).toBe("certifications");
    expect(document.activeElement).toBe(tabOf("Certificações"));

    await press("Certificações", "ArrowRight");
    expect(changes.at(-1)).toBe("info");
    expect(document.activeElement).toBe(tabOf("Informações"));

    await press("Certificações", "Home");
    expect(changes.at(-1)).toBe("info");
    expect(document.activeElement).toBe(tabOf("Informações"));
  });
});
