// @vitest-environment jsdom
import { act } from "react";

import { type Root, createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { defaultMessages } from "../../../messages/default-messages.js";
import type { ExperienciasFichaProps } from "../../../types/domain/games/experiencias-ficha-props.js";

import { ExperienciasFicha } from "./experiencias-ficha.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const messages = defaultMessages.experienciasFicha;

let host: HTMLDivElement;
let root: Root;

function render(props: ExperienciasFichaProps) {
  act(() => root.render(<ExperienciasFicha {...props} />));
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

describe("ficha do jogo de Experiências", () => {
  it("mostra como jogar, recompensa, risco e créditos completos", () => {
    render({
      title: "Eco",
      category: "Memória",
      howToPlay: "Repita a sequência de pads e cada erro custa faíscas.",
      rewardLabel: "Prêmio: 5 faíscas · meta 600",
      riskLabel: "Risco: 2 faíscas por erro",
      riskFree: false,
      credits: [
        {
          name: "Minigames do Énóis",
          author: "Énóis",
          license: "Autoria própria",
          url: "https://kenney.nl",
          resources: "SVG/CSS e sons WebAudio sintetizados.",
        },
      ],
    });
    const ficha = host.querySelector('[data-testid="experiencias-ficha"]');
    expect(ficha).not.toBeNull();
    expect(host.textContent).toContain(messages.title);
    expect(host.textContent).toContain("Eco");
    expect(host.textContent).toContain("Memória");
    expect(host.textContent).toContain(messages.howToPlayTitle);
    expect(host.textContent).toContain("Repita a sequência de pads");
    const reward = host.querySelector('[data-testid="experiencias-ficha-reward"]');
    expect(reward?.textContent).toContain(messages.rewardTitle);
    expect(reward?.textContent).toContain("Prêmio: 5 faíscas · meta 600");
    const risk = host.querySelector('[data-testid="experiencias-ficha-risk"]');
    expect(risk?.textContent).toContain(messages.riskTitle);
    expect(risk?.textContent).toContain("Risco: 2 faíscas por erro");
    const credits = host.querySelector('[data-testid="experiencias-ficha-credits"]');
    expect(credits?.textContent).toContain(messages.creditsTitle);
    expect(credits?.textContent).toContain("Minigames do Énóis");
    expect(credits?.textContent).toContain(messages.authorLabel);
    expect(credits?.textContent).toContain("Énóis");
    expect(credits?.textContent).toContain(messages.licenseLabel);
    expect(credits?.textContent).toContain("Autoria própria");
    expect(credits?.textContent).toContain(messages.urlLabel);
    expect(credits?.textContent).toContain("https://kenney.nl");
    expect(credits?.textContent).toContain(messages.resourcesLabel);
    expect(credits?.textContent).toContain("SVG/CSS e sons WebAudio sintetizados.");
  });

  it("mostra jogo sem risco e omite créditos quando a lista está vazia", () => {
    render({
      title: "Na Mosca",
      category: "Precisão",
      howToPlay: "Acerte moscas.",
      rewardLabel: "Prêmio: 5 faíscas · meta 1000",
      riskLabel: "Sem risco de faíscas",
      riskFree: true,
      credits: [],
    });
    const risk = host.querySelector('[data-testid="experiencias-ficha-risk"]');
    expect(risk?.textContent).toContain("Sem risco de faíscas");
    expect(host.querySelector('[data-testid="experiencias-ficha-credits"]')).toBeNull();
    expect(host.textContent).not.toContain(messages.creditsTitle);
    expect(host.textContent).not.toContain(messages.urlLabel);
  });

  it("omite os blocos de recompensa e risco quando não há rótulos", () => {
    render({
      title: "Quebra-cabeça",
      category: "Raciocínio",
      howToPlay: "Deslize as peças.",
      credits: [],
    });
    expect(host.querySelector('[data-testid="experiencias-ficha-reward"]')).toBeNull();
    expect(host.querySelector('[data-testid="experiencias-ficha-risk"]')).toBeNull();
    expect(host.textContent).toContain("Quebra-cabeça");
    expect(host.textContent).toContain("Deslize as peças.");
  });
});
