// @vitest-environment jsdom
import { act } from "react";

import { type Root, createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { defaultMessages } from "../../../messages/default-messages.js";

import { DailyGamesPanel } from "./daily-games-panel.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const messages = defaultMessages.dailyGamesPanel;

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

const buttons = () => [...host.querySelectorAll<HTMLButtonElement>("nav button")];

describe("painel de jogos diários", () => {
  it("mostra só Palavras e Labirinto, com progresso de 2 desafios e sem Blocos", () => {
    act(() =>
      root.render(
        <DailyGamesPanel
          wordsStatus="WON"
          mazeStatus="IN_PROGRESS"
          communityHref="/games"
          prizes={[{ label: "1º lugar", amountLabel: "50" }]}
          words={<p>jogo palavras</p>}
          maze={<p>jogo labirinto</p>}
        />,
      ),
    );

    expect(messages.subtitle).toContain("Dois desafios");
    expect(host.textContent).toContain(messages.subtitle);
    expect(host.textContent).toContain("1 de 2");
    expect(host.textContent).not.toContain("3");
    expect(host.textContent).toContain(messages.prizesTitle);
    expect(host.textContent).toContain("1º lugar");
    expect(buttons().map((button) => button.textContent)).toEqual([
      expect.stringContaining(messages.words),
      expect.stringContaining(messages.maze),
    ]);
    expect(host.textContent).not.toMatch(/Blocos/i);
    expect(host.textContent).toContain("jogo palavras");
    expect(host.textContent).not.toContain("jogo labirinto");

    act(() => buttons()[1]!.click());
    expect(host.textContent).toContain("jogo labirinto");
    expect(host.textContent).not.toContain("jogo palavras");
  });

  it("conta 2 de 2 quando Palavras e Labirinto foram vencidos", () => {
    act(() =>
      root.render(
        <DailyGamesPanel
          wordsStatus="WON"
          mazeStatus="WON"
          communityHref="/games"
          words={<p>jogo palavras</p>}
          maze={<p>jogo labirinto</p>}
        />,
      ),
    );
    expect(host.textContent).toContain(messages.completedCount(2));
    expect(host.textContent).toContain("2 de 2");
    expect(buttons()).toHaveLength(2);
    expect(host.textContent).not.toMatch(/Blocos/i);
  });
});
