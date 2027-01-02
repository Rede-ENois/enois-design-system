// @vitest-environment jsdom
import { act } from "react";

import { type Root, createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { defaultMessages } from "../../../messages/default-messages.js";
import type { CronicasProps } from "../../../types/domain/games/cronicas-props.js";
import type { CronicasState } from "../../../types/domain/games/cronicas-state.js";

import { CronicasRpg } from "./cronicas.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const copy = defaultMessages.cronicas;

const BASE: CronicasState = {
  game: "cronicas",
  version: 3,
  servidorEm: 1_700_000_000_000,
  classe: "guerreiro",
  iniciado: true,
  nivel: 2,
  nivelMax: 20,
  xp: 15,
  xpProximo: 75,
  pontosAtributo: 2,
  atributos: { forca: 6, agilidade: 3, intelecto: 2, vitalidade: 6 },
  hp: 32,
  hpMax: 40,
  mp: 10,
  mpMax: 10,
  ataque: 11,
  defesa: 3,
  criticoPercent: 11,
  esquivaPercent: 3,
  ouro: 65,
  equipamento: { arma: "arma_graveto", armadura: null, acessorio: null },
  inventario: [
    { id: "pocao_pequena", qtd: 2 },
    { id: "espada_curta", qtd: 1 },
    { id: "pele_curtida", qtd: 2 },
    { id: "teia_seda", qtd: 1 },
  ],
  habilidades: [{ id: "golpe_firme", custoMp: 3 }],
  zonas: [
    {
      id: "clareira",
      desbloqueada: true,
      chefeDerrotado: false,
      requisitoChefeId: null,
      chefeId: "guardiao_clareira",
    },
    {
      id: "bosque",
      desbloqueada: false,
      chefeDerrotado: false,
      requisitoChefeId: "guardiao_clareira",
      chefeId: "loba_alfa",
    },
    {
      id: "ruinas",
      desbloqueada: false,
      chefeDerrotado: false,
      requisitoChefeId: "loba_alfa",
      chefeId: "golem_escoria",
    },
    {
      id: "forja",
      desbloqueada: false,
      chefeDerrotado: false,
      requisitoChefeId: "golem_escoria",
      chefeId: "senhor_forja",
    },
  ],
  expedicao: null,
  veneno: null,
  missoes: [
    {
      id: "principal_guardiao",
      tipo: "principal",
      progresso: 1,
      alvo: 1,
      concluida: true,
      resgatada: false,
      recompensaOuro: 30,
      recompensaItemId: "pocao_pequena",
      recompensaItemQtd: 1,
    },
    {
      id: "secundaria_cacada",
      tipo: "secundaria",
      progresso: 2,
      alvo: 5,
      concluida: false,
      resgatada: false,
      recompensaOuro: 25,
      recompensaItemId: null,
      recompensaItemQtd: 0,
    },
  ],
  conquistas: [
    {
      id: "conquista_guardiao",
      recompensaMf: 2000,
      alcancada: true,
      resgatada: false,
    },
    {
      id: "conquista_loba",
      recompensaMf: 2000,
      alcancada: false,
      resgatada: false,
    },
  ],
  receitas: [
    {
      id: "receita_cota_malha",
      itemId: "cota_malha",
      ouro: 25,
      materiais: [
        { id: "pele_curtida", qtd: 2 },
        { id: "teia_seda", qtd: 1 },
      ],
      disponivel: true,
    },
    {
      id: "receita_cajado_arcano",
      itemId: "cajado_arcano",
      ouro: 30,
      materiais: [
        { id: "essencia_arcana", qtd: 1 },
        { id: "osso_antigo", qtd: 1 },
      ],
      disponivel: false,
    },
  ],
  loja: [
    { id: "pocao_pequena", precoOuro: 8 },
    { id: "espada_longa", precoOuro: 70 },
  ],
  diaria: {
    dia: "2027-01-10",
    abates: 3,
    alvo: 3,
    concluida: true,
    resgatada: false,
    recompensaMf: 1000,
  },
  log: [],
};

const BOSS_STATE: CronicasState = {
  ...BASE,
  version: 9,
  hp: 21,
  mp: 2,
  veneno: { turnos: 1, dano: 3 },
  expedicao: {
    zona: "bosque",
    passo: 4,
    totalPassos: 4,
    chefe: true,
    apostaOuro: 20,
    inimigo: {
      id: "loba_alfa",
      hp: 58,
      hpMax: 130,
      ataque: 14,
      defesa: 4,
      comportamento: "furia",
      intencao: "ataque",
      turno: 4,
      enfurecido: true,
      esquivo: false,
    },
  },
  log: [
    {
      tipo: "dano",
      alvo: "inimigo",
      valor: 18,
      valorSecundario: 0,
      critico: true,
      esquiva: false,
      ref: "habilidade",
    },
    {
      tipo: "dano",
      alvo: "jogador",
      valor: 9,
      valorSecundario: 0,
      critico: false,
      esquiva: false,
      ref: "furia",
    },
    {
      tipo: "veneno",
      alvo: "jogador",
      valor: 3,
      valorSecundario: 0,
      critico: false,
      esquiva: false,
      ref: "aplicado",
    },
    {
      tipo: "vitoria",
      alvo: "inimigo",
      valor: 130,
      valorSecundario: 60,
      critico: false,
      esquiva: false,
      ref: "loba_alfa",
    },
  ],
};

const WANDER_STATE: CronicasState = {
  ...BASE,
  version: 5,
  mp: 10,
  inventario: [],
  expedicao: {
    zona: "clareira",
    passo: 1,
    totalPassos: 4,
    chefe: false,
    apostaOuro: 0,
    inimigo: {
      id: "slime_verde",
      hp: 16,
      hpMax: 16,
      ataque: 5,
      defesa: 0,
      comportamento: "basico",
      intencao: "ataque",
      turno: 0,
      enfurecido: false,
      esquivo: false,
    },
  },
  log: [],
};

let host: HTMLDivElement;
let root: Root;

function baseProps(overrides: Partial<CronicasProps> = {}): CronicasProps {
  return {
    loading: false,
    loadError: false,
    onRetryLoad: vi.fn(),
    state: BASE,
    onStart: vi.fn(),
    onSpendAttribute: vi.fn(),
    onStartExpedition: vi.fn(),
    onAction: vi.fn(),
    onRest: vi.fn(),
    onEquip: vi.fn(),
    onUnequip: vi.fn(),
    onBuy: vi.fn(),
    onCraft: vi.fn(),
    onClaimMission: vi.fn(),
    onClaimAchievement: vi.fn(),
    onClaimDaily: vi.fn(),
    ...overrides,
  };
}

function render(props: Partial<CronicasProps> = {}) {
  act(() => root.render(<CronicasRpg {...baseProps(props)} />));
}

function byTestId<T extends Element = HTMLElement>(id: string): T {
  const found = host.querySelector<T>(`[data-testid="${id}"]`);
  if (!found) throw new Error(`elemento ${id} não encontrado`);
  return found;
}

function clickButton(testId: string) {
  act(() => byTestId<HTMLButtonElement>(testId).click());
}

function typeInto(input: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value")?.set;
  setter?.call(input, value);
  input.dispatchEvent(new Event("input", { bubbles: true }));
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

describe("Crônicas de Énóis — view", () => {
  it("mostra loading, erro com retry, links, som e escolha de classe", () => {
    render({ loading: true, state: null });
    expect(host.textContent).toContain(copy.loading);

    const onRetryLoad = vi.fn();
    render({ loadError: true, state: null, onRetryLoad });
    expect(host.textContent).toContain(copy.loadError);
    const retry = Array.from(host.querySelectorAll("button")).find((botao) =>
      botao.textContent?.includes(copy.retry),
    );
    act(() => retry?.click());
    expect(onRetryLoad).toHaveBeenCalledTimes(1);

    const onStart = vi.fn();
    const onToggleSound = vi.fn();
    render({
      state: { ...BASE, iniciado: false, classe: null },
      onStart,
      onToggleSound,
      soundEnabled: false,
      actionError: "Falha ao iniciar",
      backHref: "/experiencias",
      walletHref: "/carteira",
      walletLabel: "12 faíscas",
    });
    expect(byTestId("cronicas-action-error").textContent).toContain("Falha ao iniciar");
    expect(host.querySelector('a[href="/experiencias"]')).not.toBeNull();
    expect(byTestId("cronicas-wallet").getAttribute("href")).toBe("/carteira");
    expect(byTestId("cronicas-wallet-label").textContent).toBe("12 faíscas");
    expect(host.textContent).toContain(copy.startTitle);
    expect(host.querySelectorAll('[data-testid^="cronicas-classe-"]').length).toBe(3);
    const arcanista = byTestId("cronicas-classe-arcanista");
    expect(arcanista.textContent).toContain(copy.classes.arcanista.name);
    expect(arcanista.textContent).toContain(copy.classes.arcanista.description);
    expect(arcanista.textContent).toContain(copy.abilities.faisca_arcana.name);
    expect(arcanista.textContent).toContain("7");

    const som = byTestId<HTMLButtonElement>("cronicas-som");
    expect(som.getAttribute("aria-label")).toBe(copy.soundOff);
    act(() => som.click());
    expect(onToggleSound).toHaveBeenCalledTimes(1);

    clickButton("cronicas-iniciar-arcanista");
    expect(onStart).toHaveBeenCalledWith("arcanista");

    render({
      state: { ...BASE, iniciado: false, classe: null },
      pendingAction: "iniciar:ladino",
    });
    expect(byTestId("cronicas-iniciar-ladino").textContent).toContain(copy.starting);
    expect(byTestId<HTMLButtonElement>("cronicas-iniciar-ladino").disabled).toBe(true);
  });

  it("mostra a ficha, permite atributo, descanso, resgates, aposta e ações do acampamento", () => {
    const onSpendAttribute = vi.fn();
    const onRest = vi.fn();
    const onClaimDaily = vi.fn();
    const onClaimMission = vi.fn();
    const onClaimAchievement = vi.fn();
    const onStartExpedition = vi.fn();
    const onEquip = vi.fn();
    const onUnequip = vi.fn();
    const onBuy = vi.fn();
    const onCraft = vi.fn();
    render({
      onSpendAttribute,
      onRest,
      onClaimDaily,
      onClaimMission,
      onClaimAchievement,
      onStartExpedition,
      onEquip,
      onUnequip,
      onBuy,
      onCraft,
    });

    expect(byTestId("cronicas-nivel").textContent).toBe(copy.levelLabel(2, 20));
    expect(byTestId("cronicas-ouro").textContent).toContain(copy.goldValue(65));
    expect(byTestId("cronicas-ataque").textContent).toContain(copy.statValue(11));
    expect(byTestId("cronicas-defesa").textContent).toContain(copy.statValue(3));
    expect(byTestId("cronicas-critico").textContent).toContain(copy.percentValue(11));
    expect(byTestId("cronicas-hp").textContent).toContain(copy.hpValue(32, 40));
    expect(byTestId("cronicas-mp").textContent).toContain(copy.mpValue(10, 10));
    expect(
      byTestId("cronicas-xp").querySelector('[role="progressbar"]')?.getAttribute("aria-valuenow"),
    ).toBe("15");
    expect(host.textContent).toContain(copy.pointsAvailable(2));

    clickButton("cronicas-atributo-forca");
    expect(onSpendAttribute).toHaveBeenCalledWith("forca");
    clickButton("cronicas-descansar");
    expect(onRest).toHaveBeenCalledTimes(1);
    clickButton("cronicas-diaria-resgatar");
    expect(onClaimDaily).toHaveBeenCalledTimes(1);
    clickButton("cronicas-resgatar-missao-principal_guardiao");
    expect(onClaimMission).toHaveBeenCalledWith("principal_guardiao");
    expect(byTestId<HTMLButtonElement>("cronicas-resgatar-missao-secundaria_cacada").disabled).toBe(
      true,
    );
    clickButton("cronicas-resgatar-conquista-conquista_guardiao");
    expect(onClaimAchievement).toHaveBeenCalledWith("conquista_guardiao");
    expect(byTestId<HTMLButtonElement>("cronicas-resgatar-conquista-conquista_loba").disabled).toBe(
      true,
    );

    expect(host.textContent).toContain(copy.zoneLocked(copy.enemies.guardiao_clareira));
    expect(host.querySelector('[data-testid="cronicas-iniciar-expedicao-bosque"]')).toBeNull();

    const aposta = byTestId<HTMLInputElement>("cronicas-aposta-clareira");
    act(() => typeInto(aposta, "5"));
    expect(byTestId("cronicas-aposta-erro-clareira").textContent).toBe(
      copy.zoneWagerInvalid.abaixo_minimo,
    );
    expect(byTestId<HTMLButtonElement>("cronicas-iniciar-expedicao-clareira").disabled).toBe(true);
    act(() => typeInto(aposta, "150"));
    expect(byTestId("cronicas-aposta-erro-clareira").textContent).toBe(
      copy.zoneWagerInvalid.acima_maximo,
    );
    act(() => typeInto(aposta, "20"));
    expect(byTestId("cronicas-aposta-erro-clareira").textContent).toBe(
      copy.zoneWagerInvalid.confirmacao,
    );
    expect(host.textContent).toContain(copy.zoneWagerConfirm(20));
    expect(host.textContent).toContain(copy.zoneWagerPayout(40));
    expect(byTestId<HTMLButtonElement>("cronicas-iniciar-expedicao-clareira").disabled).toBe(true);
    act(() => byTestId<HTMLInputElement>("cronicas-confirmar-risco-clareira").click());
    expect(byTestId<HTMLButtonElement>("cronicas-iniciar-expedicao-clareira").disabled).toBe(false);
    clickButton("cronicas-iniciar-expedicao-clareira");
    expect(onStartExpedition).toHaveBeenCalledWith("clareira", 20);

    clickButton("cronicas-equipar-espada_curta");
    expect(onEquip).toHaveBeenCalledWith("espada_curta");
    clickButton("cronicas-desequipar-arma");
    expect(onUnequip).toHaveBeenCalledWith("arma");
    expect(byTestId("cronicas-slot-armadura").textContent).toContain(copy.emptySlot);
    expect(byTestId("cronicas-item-pocao_pequena").textContent).toContain(copy.inventoryQty(2));

    clickButton("cronicas-forjar-receita_cota_malha");
    expect(onCraft).toHaveBeenCalledWith("receita_cota_malha");
    expect(byTestId<HTMLButtonElement>("cronicas-forjar-receita_cajado_arcano").disabled).toBe(
      true,
    );
    expect(byTestId("cronicas-receita-receita_cajado_arcano").textContent).toContain(
      copy.craftUnavailable,
    );

    clickButton("cronicas-comprar-pocao_pequena");
    expect(onBuy).toHaveBeenCalledWith("pocao_pequena");
    expect(byTestId<HTMLButtonElement>("cronicas-comprar-espada_longa").disabled).toBe(true);
    expect(byTestId("cronicas-loja-espada_longa").textContent).toContain(copy.shopNoGold);
  });

  it("mostra o combate contra chefe, intenção, veneno, ações e diário traduzido", () => {
    const onAction = vi.fn();
    render({ state: BOSS_STATE, onAction });

    expect(byTestId("cronicas-combate-passo").textContent).toBe(copy.combatStep(4, 4));
    expect(byTestId("cronicas-inimigo-nome").textContent).toBe(copy.enemies.loba_alfa);
    expect(byTestId("cronicas-inimigo").textContent).toContain(copy.combatBossTag);
    expect(byTestId("cronicas-inimigo").textContent).toContain(copy.enemyFury);
    expect(byTestId("cronicas-inimigo").textContent).toContain(copy.behaviors.furia.name);
    expect(byTestId("cronicas-inimigo").textContent).toContain(copy.behaviors.furia.description);
    expect(byTestId("cronicas-intencao").textContent).toContain(copy.intents.ataque);
    expect(byTestId("cronicas-inimigo-hp").textContent).toBe(copy.enemyHpValue(58, 130));
    expect(
      byTestId("cronicas-inimigo")
        .querySelector('[role="progressbar"]')
        ?.getAttribute("aria-valuenow"),
    ).toBe("58");
    expect(byTestId("cronicas-combate").textContent).toContain(copy.combatWager(20));
    expect(byTestId("cronicas-combate").textContent).toContain(copy.poisonActive(1, 3));
    expect(byTestId("cronicas-veneno-hero").textContent).toContain(copy.poisonActive(1, 3));
    expect(byTestId("cronicas-combate").textContent).toContain(copy.actionDefendHint(2));

    const log = byTestId("cronicas-log").textContent ?? "";
    expect(log).toContain(copy.events.habilidade("Golpe Firme", 18, true));
    expect(log).toContain(copy.events.danoInimigo("Loba Alfa", 9, false, true));
    expect(log).toContain(copy.events.venenoAplicado(3));
    expect(log).toContain(copy.events.vitoria("Loba Alfa", 130, 60));

    clickButton("cronicas-acao-atacar");
    expect(onAction).toHaveBeenCalledWith("atacar");
    clickButton("cronicas-acao-defender");
    expect(onAction).toHaveBeenCalledWith("defender");
    const habilidade = byTestId<HTMLButtonElement>("cronicas-acao-habilidade");
    expect(habilidade.disabled).toBe(true);
    expect(habilidade.textContent).toContain(copy.actionSkillNoMp("Golpe Firme"));
    clickButton("cronicas-usar-pocao_pequena");
    expect(onAction).toHaveBeenCalledWith("item", "pocao_pequena");
    const fugir = byTestId<HTMLButtonElement>("cronicas-acao-fugir");
    expect(fugir.disabled).toBe(true);
    expect(fugir.textContent).toContain(copy.actionFleeBlocked);

    render({ state: BOSS_STATE, pendingAction: "acao:atacar" });
    expect(byTestId("cronicas-acao-atacar").textContent).toContain(copy.acting);
    expect(byTestId<HTMLButtonElement>("cronicas-acao-defender").disabled).toBe(true);
  });

  it("mostra combate comum com habilidade, fuga, sem consumíveis e log vazio", () => {
    const onAction = vi.fn();
    render({ state: WANDER_STATE, onAction });

    expect(byTestId("cronicas-inimigo").textContent).toContain(copy.behaviors.basico.description);
    expect(byTestId("cronicas-sem-consumiveis").textContent).toBe(copy.actionNoItems);
    expect(byTestId("cronicas-log-vazio").textContent).toBe(copy.logEmpty);
    const habilidade = byTestId<HTMLButtonElement>("cronicas-acao-habilidade");
    expect(habilidade.disabled).toBe(false);
    expect(habilidade.textContent).toContain(copy.actionSkill("Golpe Firme", 3));
    expect(habilidade.getAttribute("aria-label")).toBe(copy.actionSkillHint("Golpe Firme"));
    clickButton("cronicas-acao-habilidade");
    expect(onAction).toHaveBeenCalledWith("habilidade");
    const fugir = byTestId<HTMLButtonElement>("cronicas-acao-fugir");
    expect(fugir.disabled).toBe(false);
    clickButton("cronicas-acao-fugir");
    expect(onAction).toHaveBeenCalledWith("fugir");
    expect(host.querySelector('[data-testid="cronicas-veneno"]')).toBeNull();
  });

  it("mostra o último evento no acampamento e estados pendentes dos botões", () => {
    render({
      state: {
        ...BASE,
        log: [
          {
            tipo: "derrota",
            alvo: "jogador",
            valor: 0,
            valorSecundario: 0,
            critico: false,
            esquiva: false,
            ref: null,
          },
        ],
      },
      pendingAction: "forjar:receita_cota_malha",
    });
    expect(byTestId("cronicas-ultimo-evento").textContent).toBe(copy.events.derrota);
    expect(byTestId("cronicas-forjar-receita_cota_malha").textContent).toContain(copy.crafting);
    expect(byTestId<HTMLButtonElement>("cronicas-forjar-receita_cota_malha").disabled).toBe(true);
    expect(byTestId<HTMLButtonElement>("cronicas-descansar").disabled).toBe(true);
  });

  it("mostra as cenas 2D do acampamento, da escolha de classe e do combate", () => {
    render();
    const cenario = byTestId("cronicas-cenario");
    expect(cenario.getAttribute("aria-label")).toBe(
      copy.campSceneLabel(copy.classes.guerreiro.name, BASE.nivel),
    );
    expect(cenario.querySelector("img")).not.toBeNull();
    render({ state: { ...BASE, iniciado: false, classe: null } });
    expect(host.querySelectorAll(".cena-cronicas__retrato").length).toBe(3);
    render({ state: BOSS_STATE, pendingAction: "acao:atacar" });
    const cena = byTestId("cronicas-cena");
    expect(cena.getAttribute("aria-label")).toBe(
      copy.sceneLabel(copy.classes.guerreiro.name, copy.enemies.loba_alfa),
    );
    expect(cena.querySelector(".cena-cronicas__inimigo--chefe")).not.toBeNull();
    expect(cena.querySelector(".cena-cronicas__heroi--atacando")).not.toBeNull();
    expect(cena.querySelectorAll(".cena-cronicas__vida span").length).toBe(2);
  });
});
