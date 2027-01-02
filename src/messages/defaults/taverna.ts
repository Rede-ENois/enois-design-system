import type { TavernaMessages } from "../../types/messages/taverna-messages.js";

const fmt = (value: number) => value.toLocaleString("pt-BR");

function fmtFaiscas(amountMf: number): string {
  const value = Math.max(0, amountMf) / 1000;
  const text = value.toLocaleString("pt-BR", { maximumFractionDigits: 3 });
  return `${text} ${value === 1 ? "faísca" : "faíscas"}`;
}

export const tavernaMessages: TavernaMessages = {
  taverna: {
    kicker: "Minigames do Énóis",
    title: "Taverna Idle",
    subtitle:
      "Sua taverna produz moedas e reputação mesmo quando você sai. Volte para melhorar a casa, contratar ajuda e resgatar os objetivos do dia.",
    loading: "Abrindo a taverna…",
    loadError: "Não foi possível abrir a taverna agora.",
    retry: "Tentar de novo",
    soundOn: "Desligar som",
    soundOff: "Ligar som",
    backToHub: "Todas as brincadeiras",
    wallet: "Ver carteira",
    sceneLabel: "Cenário da taverna",
    coinsLabel: "Moedas da taverna",
    reputationLabel: "Reputação",
    ratePerHour: (rate) => `+${fmt(rate)}/h`,
    offlineCapNotice: "A produção continua por até 8 h enquanto você está fora.",
    offlineCapActive:
      "Você ficou fora bastante tempo: a taverna guardou o limite de 8 h de produção.",
    improvementsTitle: "Melhorias da casa",
    improvementsHint: "Cada nível aumenta a produção por hora e custa moedas da taverna.",
    improvementLevel: (level, max) => `Nível ${level}/${max}`,
    improvementProduction: (rate) => `${fmt(rate)} moedas/h`,
    improvementCost: (cost) => `${fmt(cost)} moedas`,
    improveButton: "Melhorar",
    improving: "Melhorando…",
    improvementMax: "Nível máximo",
    improvements: {
      mesas: {
        name: "Mesas",
        description: "Mais lugares para os aventureiros sentarem e pedirem.",
      },
      cozinha: {
        name: "Cozinha",
        description: "Comida quente atrai fregueses e desbloqueia receitas.",
      },
      adega: {
        name: "Adega",
        description: "Bebidas guardadas rendem moedas a cada hora.",
      },
    },
    employeesTitle: "Funcionários",
    employeesHint: "Cada contratação é única e soma bônus à produção e à reputação.",
    hireButton: (cost) => `Contratar · ${fmt(cost)} moedas`,
    hiring: "Contratando…",
    hired: "Contratado",
    locked: "Bloqueado",
    requires: (name, level) => `Exige ${name} nível ${level}`,
    productionBonus: (percent) => `+${percent}% de produção`,
    reputationBonus: (perHour) => `+${fmt(perHour)} reputação/h`,
    employees: {
      criado: { name: "Criado", description: "Serve as mesas e mantém o salão girando." },
      cozinheira: { name: "Cozinheira", description: "Cuida do fogão e acelera o preparo." },
      bardo: { name: "Bardo", description: "Anima a taverna e espalha a fama da casa." },
    },
    recipesTitle: "Receitas",
    recipesHint: "A cozinha desbloqueia receitas que aumentam a produção.",
    recipeUnlocked: "Desbloqueada",
    recipeLocked: (level) => `Cozinha nível ${level}`,
    recipeBonus: (percent) => `+${percent}% de produção`,
    recipes: {
      sopa_raizes: {
        name: "Sopa de raízes",
        description: "Prato simples que aquece quem chega da estrada.",
      },
      ensopado_viajante: {
        name: "Ensopado do viajante",
        description: "Refogado forte, pedido por quem viaja longe.",
      },
      assado_casa: {
        name: "Assado da casa",
        description: "O prato famoso da taverna, assado por horas.",
      },
    },
    objectivesTitle: "Objetivos do dia",
    objectivesHint: "Cumpra os objetivos diários para ganhar Faíscas pelo orçamento oficial.",
    objectiveProgress: (current, target) => `${fmt(current)}/${fmt(target)}`,
    objectiveReward: (amountMf) => `Prêmio: ${fmtFaiscas(amountMf)}`,
    claimButton: (amountMf) => `Resgatar ${fmtFaiscas(amountMf)}`,
    claiming: "Resgatando…",
    claimed: "Resgatado",
    objectiveDone: "Concluído",
    objectives: {
      melhorias: {
        name: "Faça melhorias",
        description: "Compre melhorias na taverna hoje.",
      },
      moedas: { name: "Ganhe moedas", description: "Produza moedas na taverna hoje." },
      reputacao: {
        name: "Ganhe reputação",
        description: "Acumule reputação na taverna hoje.",
      },
    },
    faiscas: fmtFaiscas,
    rewardClaimed: (amountMf) => `Você ganhou ${fmtFaiscas(amountMf)}!`,
    credits:
      "Cenário 2D com sprites CC0 da Kenney (Roguelike/RPG pack, Roguelike Characters, Micro Roguelike, Tiny Town, Background Elements, Foliage e Particle Pack).",
    progressLabel: (name) => `Progresso de ${name}`,
  },
};
