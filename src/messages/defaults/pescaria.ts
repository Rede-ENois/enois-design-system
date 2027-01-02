import type { PescariaMessages } from "../../types/messages/pescaria-messages.js";

const fmt = (value: number) => Math.max(0, Math.round(value)).toLocaleString("pt-BR");

function fmtFaiscas(amountMf: number): string {
  const value = Math.max(0, amountMf) / 1000;
  const text = value.toLocaleString("pt-BR", { maximumFractionDigits: 3 });
  return `${text} ${value === 1 ? "faísca" : "faíscas"}`;
}

const pct = (value: number) => `${fmt(value)}%`;

export const pescariaMessages: PescariaMessages = {
  pescaria: {
    kicker: "Minigames do Énóis",
    title: "Pescaria de Bolso",
    subtitle:
      "Arremesse o anzol, espere a fisgada, fisgue na hora certa e pare o marcador na zona. Monte o livro de 12 espécies, venda capturas por Faíscas, compre equipamento com conchas e encare o lendário do dia.",
    loading: "Abrindo a Pescaria de Bolso…",
    loadError: "Não foi possível abrir a Pescaria de Bolso agora.",
    retry: "Tentar de novo",
    soundOn: "Desligar som",
    soundOff: "Ligar som",
    backToHub: "Todas as brincadeiras",
    wallet: "Ver carteira",
    faiscas: fmtFaiscas,
    credits: "Peixes e cenário: Fish Pack e Toon Characters da Kenney (CC0).",
    playerTitle: "Sua pescaria",
    levelLabel: (nivel) => `Nível ${nivel}`,
    xpLabel: (xp, alvo) => (alvo === null ? `${fmt(xp)} XP` : `${fmt(xp)} / ${fmt(alvo)} XP`),
    xpMax: "Nível máximo",
    conchasLabel: "Conchas",
    conchasValue: (conchas) => fmt(conchas),
    capturesLabel: "Capturas",
    capturesValue: (capturas) => fmt(capturas),
    bookProgressLabel: "Livro",
    bookProgressValue: (descobertas, total) => `${descobertas}/${total} espécies`,
    collectionPoints: (pontos) => `${fmt(pontos)} pts`,
    rarities: {
      comum: "Comum",
      rara: "Rara",
      epica: "Épica",
      lendaria: "Lendária",
    },
    peixes: {
      lambari_prateado: "Lambari prateado",
      traira_pintada: "Traíra pintada",
      tilapia_do_lago: "Tilápia do lago",
      pirarucu_dourado: "Pirarucu dourado",
      pacu_do_rio: "Pacu do rio",
      pintado: "Pintado",
      dourado_do_rio: "Dourado do rio",
      surubim_lendario: "Surubim lendário",
      robalo_prateado: "Robalo prateado",
      badejo: "Badejo",
      garoupa_azul: "Garoupa azul",
      peixe_espada: "Peixe-espada",
    },
    stageTitle: "Palco de pesca",
    stageHint:
      "Escolha o local e o equipamento que vai usar no arremesso. A pescaria acontece em duas fases: fisgar e recolher.",
    chooseLocal: "Local de pesca",
    locals: {
      lago_tranquilo: {
        name: "Lago Tranquilo",
        description: "Águas calmas com peixes leves e um pirarucu dourado lendário.",
      },
      rio_serpentino: {
        name: "Rio Serpentino",
        description: "Correnteza forte com pintados, dourados e o surubim lendário.",
      },
      mare_profundo: {
        name: "Mar Profundo",
        description: "Alto-mar com garoupas azuis e o velocíssimo peixe-espada.",
      },
    },
    localLocked: (nivel) => `Alcance o nível ${nivel}`,
    localSpecies: (especies) => `${especies} espécies`,
    equipmentLabel: "Equipamento do arremesso",
    categories: {
      vara: "Vara",
      linha: "Linha",
      isca: "Isca",
    },
    equipments: {
      vara_bambu: {
        name: "Vara de bambu",
        description: "Leve e simples: zona de recolhimento no tamanho padrão.",
      },
      vara_fibra: {
        name: "Vara de fibra",
        description: "Zona de recolhimento 25% mais larga para parar o marcador.",
      },
      vara_mestre: {
        name: "Vara mestre",
        description: "Zona de recolhimento 50% mais larga, perdoa quase qualquer parada.",
      },
      linha_comum: {
        name: "Linha comum",
        description: "Janela de fisga no tamanho padrão.",
      },
      linha_resistente: {
        name: "Linha resistente",
        description: "Janela de fisga 20% mais longa para reagir à mordida.",
      },
      linha_fluor: {
        name: "Linha fluor",
        description: "Janela de fisga 40% mais longa, ideal para peixes fortes.",
      },
      isca_massa: {
        name: "Isca de massa",
        description: "Chance padrão de 12% de vir vazio e pesos normais de raridade.",
      },
      isca_camarao: {
        name: "Isca de camarão",
        description: "Só 8% de vazio e 60% mais peso para espécies raras e maiores.",
      },
      isca_lendaria: {
        name: "Isca lendária",
        description: "Só 4% de vazio e 140% mais peso para raras, épicas e lendárias.",
      },
    },
    effectVara: (percentual) => `Zona de recolhimento em ${pct(percentual)}`,
    effectLinha: (percentual) => `Janela de fisga em ${pct(percentual)}`,
    effectIsca: (percentual, vazioPercentual) =>
      `Peso de raras em ${pct(percentual)} · ${pct(vazioPercentual)} de vazio`,
    equipmentUse: "Usar",
    castButton: "Arremessar",
    casting: "Arremessando…",
    castHint: "Clique em Arremessar para lançar o anzol e esperar a mordida.",
    sackFull: "Saco cheio: venda algumas capturas antes de arremessar.",
    challengeActiveBadge: "Expedição do dia em andamento",
    challengeCastHint:
      "O arremesso vale para a expedição do dia: o peixe é o lendário e cada tentativa conta.",
    selectLabel: "Selecionar",
    abandonButton: "Abandonar",
    abandonConfirm: "Abandonar o lance e encerrar a expedição atual?",
    abandonYes: "Sim, abandonar",
    abandonNo: "Continuar pescando",
    abandoning: "Abandonando…",
    fisgaTitle: "Aguarde a fisgada",
    fisgaWait: "Segure a ansiedade… o peixe ainda está olhando a isca.",
    fisgaBite: "Fisgou! Puxe agora!",
    fisgaAction: "Fisgar!",
    fisgaWindow: (janelaMs) => `Janela de ${fmt(janelaMs)} ms`,
    fisgaHint: "Toque no botão ou aperte Espaço assim que a bóia afundar.",
    fisgaPerfectHint: "Reaja na primeira metade da janela para garantir qualidade perfeita.",
    recolherTitle: "Puxe e pare na zona",
    recolherHint: "Segure a tensão: pare o marcador dentro da faixa colorida.",
    recolherAction: "Puxar!",
    recolherPass: "Deixar passar",
    recolherBusy: "Puxando…",
    recolherFish: (nome, tamanhoCm) => `${nome} · ${fmt(tamanhoCm)} cm fisgado`,
    recolherPerfect: "Miolo perfeito",
    recolherGood: "Zona boa",
    resultTitle: "Último arremesso",
    resultCaptured: (nome, tamanhoCm) => `${nome} de ${fmt(tamanhoCm)} cm`,
    resultQuality: {
      perfeito: "Captura perfeita",
      bom: "Boa captura",
    },
    resultRewards: (valor, conchas, xp) => `${valor} · +${fmt(conchas)} conchas · +${fmt(xp)} XP`,
    resultRecord: "Novo recorde de coleção",
    resultNewSpecies: "Espécie nova no livro",
    resultChallenge: "Expedição do dia",
    resultCedo: (nome) => `Cedo demais! O ${nome} nem tinha mordido a isca e fugiu.`,
    resultTarde: (nome) => `Tarde demais! O ${nome} cuspiu a isca antes do puxão.`,
    resultFora: (nome) => `Fora da zona! O ${nome} escapou na recolhida.`,
    resultVazio: "Nada mordeu desta vez. A isca voltou intacta.",
    resultAbandoned: "Arremesso abandonado. O peixe ficou para a próxima.",
    resultChallengeLeft: (restantes) =>
      restantes > 0
        ? `Ainda restam ${restantes} ${restantes === 1 ? "tentativa" : "tentativas"} hoje.`
        : "As tentativas da expedição de hoje acabaram.",
    sackTitle: "Saco de capturas",
    sackHint: (atual, capacidade) =>
      `${fmt(atual)} de ${fmt(capacidade)} espaços ocupados. Vender uma captura paga Faíscas pelo orçamento oficial.`,
    sackEmpty: "O saco está vazio. Arremesse e capture seu primeiro peixe.",
    sackSize: (tamanhoCm) => `${fmt(tamanhoCm)} cm`,
    sackValue: (valor) => valor,
    sackSell: "Vender",
    sackSelling: "Vendendo…",
    sackChallengeBadge: "Expedição",
    conchasGain: (conchas) => `+${fmt(conchas)} conchas`,
    xpGain: (xp) => `+${fmt(xp)} XP`,
    bookTitle: "Livro do colecionador",
    bookHint:
      "Cada espécie registrada vale pontos pelo tamanho recorde. O ranking de coleção usa essa pontuação.",
    bookUnknown: "Ainda não descoberta",
    bookCaught: (quantidade, maiorCm) =>
      `${fmt(quantidade)} ${quantidade === 1 ? "captura" : "capturas"} · maior: ${fmt(maiorCm)} cm`,
    bookPoints: (pontos) => `${fmt(pontos)} pts`,
    bookRange: (minimoCm, maximoCm) => `${fmt(minimoCm)} a ${fmt(maximoCm)} cm`,
    shopTitle: "Loja de conchas",
    shopHint:
      "Conchas são do jogo e só compram equipamento: cada peça melhora a janela de fisga, a zona de recolhimento ou as espécies raras.",
    shopCost: (conchas) => `${fmt(conchas)} conchas`,
    shopBuyCost: (conchas) => `Comprar · ${fmt(conchas)} conchas`,
    shopBuy: "Comprar",
    shopBuying: "Comprando…",
    shopOwned: "No seu equipamento",
    shopNoConchas: "Conchas insuficientes",
    shopTier: (tier) => `Nível ${tier}`,
    challengeTitle: "Desafio diário",
    challengeHint:
      "Todos os dias um peixe lendário diferente é o alvo da expedição. São 3 tentativas; o treino é grátis e a entrada paga vale prêmio.",
    challengeTarget: (peixe, local) => `${peixe} no ${local}`,
    challengeProgress: (restantes, total) =>
      `${fmt(restantes)} de ${fmt(total)} tentativas restantes`,
    challengeFree: "Treino grátis",
    challengeFreeHint: "Sem custo e sem prêmio em Faíscas: vale para treinar e preencher o livro.",
    challengePaid: (entrada, premio) => `Entrada de ${entrada} · prêmio de ${premio}`,
    challengePaidHint:
      "A entrada é cobrada uma vez por dia ao confirmar. Se a expedição falhar ou for abandonada, a entrada fica no cofre; vencendo, você resgata o prêmio.",
    challengeConfirm: (entrada) => `Confirmo o gasto de ${entrada} na entrada do desafio`,
    challengeStartFree: "Começar treino grátis",
    challengeStartPaid: (entrada) => `Começar valendo ${entrada}`,
    challengeStarting: "Preparando a expedição…",
    challengeActive: "Expedição em andamento",
    challengeActiveHint:
      "Use o palco de pesca para arremessar contra o lendário do dia. Você pode abandonar a expedição pelo palco.",
    challengeWon: (premio) => `Lendário do dia fisgado! Resgate o prêmio de ${premio}.`,
    challengeClaim: (premio) => `Resgatar ${premio}`,
    challengeClaiming: "Resgatando…",
    challengeClaimed: "Prêmio de hoje já resgatado",
    challengeLost: "A expedição paga terminou sem capturar o lendário de hoje.",
    challengeFreeWon: "Treino concluído! Sem entrada paga não há prêmio em Faíscas.",
    challengeRetry: "Tentar de novo (entrada de hoje já paga)",
    challengeRetryHint: "A entrada já foi cobrada hoje; uma nova expedição não custa nada a mais.",
    achievementsTitle: "Conquistas do livro",
    achievementsHint:
      "Cinco marcos do livro pagam Faíscas uma vez por conta, pelo orçamento oficial (6 faíscas no total).",
    achievements: {
      conquista_primeira_pescaria: {
        name: "Primeira fisgada",
        description: "Capture o primeiro peixe.",
      },
      conquista_5_especies: {
        name: "Colecionador iniciante",
        description: "Registre 5 espécies diferentes no livro.",
      },
      conquista_10_especies: {
        name: "Quase completo",
        description: "Registre 10 espécies diferentes no livro.",
      },
      conquista_lendario: {
        name: "Caçador de lendas",
        description: "Capture uma espécie lendária.",
      },
      conquista_livro_completo: {
        name: "Livro completo",
        description: "Registre as 12 espécies do livro.",
      },
    },
    achievementClaim: (recompensa) => `Resgatar ${recompensa}`,
    achievementClaiming: "Resgatando…",
    achievementClaimed: "Resgatada",
    achievementLocked: "Bloqueada",
    rankingTitle: "Ranking de coleção",
    rankingHint:
      "Top 20 por pontuação do livro (some os pontos base e o maior tamanho de cada espécie).",
    rankingLoading: "Carregando ranking…",
    rankingEmpty: "Ninguém pontuou no livro ainda. Seja a primeira pessoa a registrar uma espécie.",
    rankingEntry: (rank, nome, username, pontos, especies, capturas, nivel) =>
      `#${rank} ${nome} (@${username}) · ${fmt(pontos)} pts · ${fmt(especies)} espécies · ${fmt(capturas)} capturas · nível ${nivel}`,
  },
};
