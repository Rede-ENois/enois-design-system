import type { MinaMessages } from "../../types/messages/mina-messages.js";

const fmt = (value: number) => value.toLocaleString("pt-BR");

function fmtFaiscas(amountMf: number): string {
  const value = Math.max(0, amountMf) / 1000;
  const text = value.toLocaleString("pt-BR", { maximumFractionDigits: 3 });
  return `${text} ${value === 1 ? "faísca" : "faíscas"}`;
}

export const minaMessages: MinaMessages = {
  mina: {
    kicker: "Minigames do Énóis",
    title: "Mina Infinita",
    subtitle:
      "Clique na rocha para minerar, melhore a picareta e os mineradores, e cave fundo enfrentando um chefe a cada 5 andares. A mina produz até 8 h offline.",
    loading: "Abrindo a mina…",
    loadError: "Não foi possível abrir a mina agora.",
    retry: "Tentar de novo",
    soundOn: "Desligar som",
    soundOff: "Ligar som",
    backToHub: "Todas as brincadeiras",
    wallet: "Ver carteira",
    oreLabel: "Minério",
    oreRate: (rate) => `+${fmt(rate)}/h`,
    crystalsLabel: "Cristais",
    depthLabel: (depth, max) => `Profundidade ${depth}/${max}`,
    clickPower: (power) => `+${fmt(power)} por clique`,
    bonusPercentual: (percent) => `+${percent - 100}% de bônus`,
    rockLabel: "Rocha da mina",
    sceneLabel: (profundidade, comChefe) =>
      comChefe
        ? `Mina na profundidade ${profundidade}, com um chefe bloqueando a descida`
        : `Mina na profundidade ${profundidade}, com minério para extrair`,
    mineButton: "Minerar",
    mineHint: "Clique ou toque na rocha (ou aperte Espaço) para tirar minério.",
    floatingGain: (amount) => `+${fmt(amount)}`,
    bossTitle: (depth) => `Chefe do andar ${depth}`,
    bossHp: (hp, max) => `${fmt(hp)} / ${fmt(max)} de dureza`,
    bossHitButton: "Golpear chefe",
    bossHitting: "Golpeando…",
    bossHint: "A rocha-chefe bloqueia a descida: quebre-a para ganhar cristais e uma relíquia.",
    bossDefeated: (depth) => `Chefe do andar ${depth} quebrado!`,
    bossProgressLabel: (depth) => `Dureza do chefe do andar ${depth}`,
    improvementsTitle: "Melhorias da mina",
    improvementsHint: "Gaste minério (e cristais na forja) para minerar mais rápido.",
    improvementLevel: (level, max) => `Nível ${level}/${max}`,
    improvementProduction: (rate) => `${fmt(rate)} minério/h`,
    oreCost: (cost) => `${fmt(cost)} de minério`,
    crystalCost: (cost) => `${fmt(cost)} ${cost === 1 ? "cristal" : "cristais"}`,
    improveButton: "Melhorar",
    improving: "Melhorando…",
    improvementMax: "Nível máximo",
    locked: "Bloqueado",
    improvementLocked: (requisito) => `Exige profundidade ${requisito}`,
    improvements: {
      picareta: {
        name: "Picareta",
        description: "Firme e afiada para arrancar mais minério a cada golpe.",
        effect: "+1 de poder base por nível",
      },
      aprendiz: {
        name: "Aprendiz",
        description: "Minerador que trabalha sozinho enquanto você explora.",
        effect: "",
      },
      duende: {
        name: "Duende",
        description: "Trabalha no escuro e rende bem mais que o aprendiz.",
        effect: "",
      },
      forja: {
        name: "Forja de cristais",
        description: "Cristais lapidados viram força permanente para toda a mina.",
        effect: "+25% de minério por nível",
      },
    },
    digButton: "Escavar",
    digCost: (cost) => `Escavar · ${fmt(cost)} de minério`,
    digging: "Escavando…",
    digMax: "Profundidade máxima",
    digBossBlocked: "Quebre o chefe primeiro",
    digNext: (depth) => `Próximo andar: ${depth}`,
    relicsTitle: "Relíquias",
    relicsHint: "Uma relíquia por chefe vencido; cada uma soma +5% de minério.",
    relicsEmpty: "Nenhuma relíquia ainda. Vença o primeiro chefe no andar 5.",
    relicLabel: (depth) => `Relíquia do andar ${depth}`,
    milestonesTitle: "Marcos da mina",
    milestonesHint: "Marcos de profundidade pagam Faíscas uma vez pelo orçamento oficial.",
    milestoneDepth: (depth) => `Andar ${depth}`,
    milestoneReward: (amountMf) => `Prêmio: ${fmtFaiscas(amountMf)}`,
    milestoneReached: "Alcançado",
    milestoneLocked: "Bloqueado",
    claimButton: (amountMf) => `Resgatar ${fmtFaiscas(amountMf)}`,
    claiming: "Resgatando…",
    claimed: "Resgatado",
    faiscas: fmtFaiscas,
    offlineCapNotice: "A produção automática continua por até 8 h enquanto você está fora.",
    offlineCapActive: "Você ficou fora bastante tempo: a mina guardou o limite de 8 h de produção.",
    credits:
      "Cenário 2D com sprites CC0 da Kenney (Roguelike/RPG pack, Roguelike Characters, Micro Roguelike, Tiny Town, Background Elements, Foliage e Particle Pack).",
    progressLabel: (name) => `Progresso de ${name}`,
  },
};
