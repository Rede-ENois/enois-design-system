import type { FortalezaMessages } from "../../types/messages/fortaleza-messages.js";

const fmt = (value: number) => Math.max(0, Math.round(value)).toLocaleString("pt-BR");

function fmtFaiscas(amountMf: number): string {
  const value = Math.max(0, amountMf) / 1000;
  const text = value.toLocaleString("pt-BR", { maximumFractionDigits: 3 });
  return `${text} ${value === 1 ? "faísca" : "faíscas"}`;
}

const decimal = (value: number) =>
  (Math.max(0, value) / 10).toLocaleString("pt-BR", { maximumFractionDigits: 1 });

const ouro = (valor: number) => `${fmt(valor)} de ouro`;

export const fortalezaMessages: FortalezaMessages = {
  fortaleza: {
    kicker: "Minigames do Énóis",
    title: "Última Fortaleza",
    subtitle:
      "Um tower defense por ondas: monte torres pelo caminho, escolha melhorias e especializações, segure os chefes e resgate Faíscas nas conquistas e no desafio diário. A simulação roda no servidor.",
    loading: "Preparando a fortaleza…",
    loadError: "Não foi possível abrir a Última Fortaleza agora.",
    retry: "Tentar de novo",
    soundOn: "Desligar som",
    soundOff: "Ligar som",
    backToHub: "Todas as brincadeiras",
    wallet: "Ver carteira",
    faiscas: fmtFaiscas,
    mapsTitle: "Escolha o mapa",
    mapsHint:
      "Cada mapa tem um caminho e um chefe próprios. Escolha a dificuldade e comece uma partida de campanha.",
    difficultyLabel: "Dificuldade",
    difficulties: {
      facil: {
        name: "Fácil",
        description: "Mais vida, ouro extra e inimigos mais fracos e lentos.",
      },
      normal: {
        name: "Normal",
        description: "A experiência equilibrada, com valores cheios.",
      },
      dificil: {
        name: "Difícil",
        description: "Menos vida e ouro, inimigos mais fortes e rápidos.",
      },
    },
    mapas: {
      vau_do_rio: {
        name: "Vau do Rio",
        description:
          "Caminho curto em zigue-zague no centro do tabuleiro. Chefe: Capitão Batedor, que invoca reforços ao cair para metade da vida.",
      },
      serpentina: {
        name: "Serpentina",
        description:
          "Caminho longo em S que cruza o tabuleiro inteiro. Chefe: Colosso de Pedra, blindado e imune a lentidão.",
      },
      ultima_muralha: {
        name: "Última Muralha",
        description:
          "Curva fechada em volta da muralha. Chefe: Arquimago da Brasa, que cura aliados e resiste a magia.",
      },
    },
    mapStats: (ondas, vida, ouroBase) =>
      `${fmt(ondas)} ondas · ${fmt(vida)} de vida · ${fmt(ouroBase)} de ouro`,
    startButton: (mapa, dificuldade) => `Defender ${mapa} · ${dificuldade}`,
    starting: "Entrando na fortaleza…",
    challengeTitle: "Desafio diário",
    challengeHint:
      "Todo dia um desafio fixo na Serpentina: 8 ondas, 20 de vida e 180 de ouro, com a mesma seed para todo mundo. Treine de graça ou pague a entrada de 1 faísca para concorrer ao prêmio de 2 faíscas.",
    challengeOdds: (entrada, premio) =>
      `Entrada opcional de ${entrada} e prêmio de ${premio}. Se você perder ou abandonar, a entrada fica no cofre.`,
    challengeFree: "Treinar de graça (sem prêmio)",
    challengeFreeHint: "Você joga o desafio do dia sem pagar nada e sem direito ao prêmio.",
    challengePaid: (entrada, premio) => `Entrar valendo ${entrada} · prêmio de ${premio}`,
    challengePaidHint:
      "A entrada sai uma vez por dia da sua carteira; o prêmio só é liberado após vencer as 8 ondas.",
    challengeEntryPaid:
      "A entrada de hoje já está paga: você pode tentar o desafio de novo sem pagar outra vez.",
    challengeConfirm: (entrada) =>
      `Confirmo o risco: pago ${entrada} agora e só recebo o prêmio se vencer o desafio de hoje.`,
    challengeStartFree: "Jogar desafio grátis",
    challengeStartPaid: (entrada) => `Pagar ${entrada} e jogar`,
    challengeStarting: "Entrando no desafio…",
    challengeClaim: (premio) => `Resgatar ${premio}`,
    challengeClaimed: "Prêmio do desafio de hoje já resgatado",
    challengePendingVictory:
      "Vença as 8 ondas do desafio de hoje com a entrada paga para liberar o prêmio.",
    challengeLocked: "A entrada paga de hoje libera o prêmio do desafio.",
    lastResultTitle: "Último resultado",
    lastResultVictory: "Vitória!",
    lastResultDefeat: "A fortaleza caiu",
    lastResultSummary: (pontuacao, ondas, total) =>
      `${pontuacao} pts · ${fmt(ondas)}/${fmt(total)} ondas`,
    lastResultRecord: "Novo recorde pessoal!",
    conquestsTitle: "Conquistas de campanha",
    conquestsHint:
      "Conquistas pagam Faíscas uma vez por conta pelo orçamento oficial (7 faíscas no total, somando o desafio diário).",
    conquistas: {
      conquista_onda_10: {
        name: "Muralha Firme",
        description: "Conclua 10 ondas em qualquer partida de campanha.",
      },
      conquista_vitoria_vau: {
        name: "Vau Defendido",
        description: "Vença o Vau do Rio em qualquer dificuldade.",
      },
      conquista_vitoria_serpentina: {
        name: "Serpentina Domada",
        description: "Vença a Serpentina em qualquer dificuldade.",
      },
      conquista_vitoria_muralha: {
        name: "Última Muralha de Pé",
        description: "Vença a Última Muralha em qualquer dificuldade.",
      },
      conquista_lenda: {
        name: "Lenda da Fortaleza",
        description: "Vença qualquer mapa no modo Difícil.",
      },
    },
    claimReward: (faiscas) => `Resgatar ${faiscas}`,
    claiming: "Resgatando…",
    claimed: "Resgatado",
    rewardLocked: "Bloqueado",
    rankingTitle: "Ranking",
    rankingSubtitle: (mapa, dificuldade) => `${mapa} · ${dificuldade}`,
    rankingLoading: "Carregando ranking…",
    rankingEmpty: "Ninguém pontuou neste mapa e dificuldade ainda.",
    rankingEntry: (rank, nome, pontuacao, ondas) =>
      `${fmt(rank)}º ${nome} · ${pontuacao} pts · ${fmt(ondas)} ondas`,
    rankingVictory: "Venceu",
    matchKicker: "Partida em andamento",
    modeLabels: { campanha: "Campanha", desafio: "Desafio diário" },
    labelVida: "Vida",
    labelOuro: "Ouro",
    labelOnda: "Onda",
    labelPontuacao: "Pontuação",
    vidaValue: (vida, max) => `${fmt(vida)} / ${fmt(max)}`,
    ouroValue: (valor) => fmt(valor),
    waveLabel: (onda, total) => `Onda ${fmt(onda)} de ${fmt(total)}`,
    scoreValue: (pontuacao) => `${fmt(pontuacao)} pts`,
    matchStatus: (mapa, dificuldade) => `${mapa} · ${dificuldade}`,
    entryBadge: (entrada) => `Entrada paga: ${entrada}`,
    boardTitle: "Campo de batalha",
    boardHint:
      "Escolha uma torre na paleta e toque numa casa livre; toque numa torre para melhorar, especializar ou vender.",
    boardLabel: "Tabuleiro 9 por 9 da fortaleza",
    cellLabel: (x, y, conteudo) => `Casa ${fmt(x + 1)}, ${fmt(y + 1)}: ${conteudo}`,
    cellPath: "caminho",
    cellFree: "livre",
    cellTower: (nome, nivel) => `${nome}, nível ${fmt(nivel)}`,
    paletteTitle: "Torres",
    paletteHint: "Cada torre tem um papel: dano único, área, lentidão ou suporte.",
    paletteCancel: "Cancelar seleção",
    towerCost: (custo) => ouro(custo),
    torres: {
      arqueira: {
        name: "Torre de Arqueiras",
        role: "Dano único",
        description: "Flechas físicas rápidas e baratas num alvo por vez.",
      },
      morteiro: {
        name: "Morteiro",
        role: "Área",
        description: "Bombas físicas lentas que atingem todos os inimigos perto do alvo.",
      },
      gelo: {
        name: "Torre de Gelo",
        role: "Controle",
        description: "Dano mágico em área que desacelera os inimigos (exceto imunes).",
      },
      estandarte: {
        name: "Estandarte",
        role: "Suporte",
        description:
          "Não ataca: aumenta o dano e a cadência das torres de ataque dentro do alcance.",
      },
    },
    selectedTitle: "Torre selecionada",
    selectedEmpty: "Toque numa torre do tabuleiro para ver os detalhes e agir.",
    towerLevel: (nivel, max) => `Nível ${fmt(nivel)}/${fmt(max)}`,
    towerNoSpecialization: "Sem especialização",
    statDano: "Dano",
    statCadencia: "Cadência",
    statAlcance: "Alcance",
    statArea: "Área",
    statSlow: "Lentidão",
    statBonusDano: "Bônus de dano",
    statBonusCadencia: "Bônus de cadência",
    statVenda: "Venda",
    valueDano: (dano) => fmt(dano),
    valueCadencia: (ticks) => `${decimal(ticks)} s`,
    valueAlcance: (alcance) => `${decimal(alcance)} células`,
    valueArea: (area) => `${decimal(area)} células`,
    valueSlow: (percent) => `${fmt(percent)}%`,
    valueBonusDano: (percent) => `+${fmt(percent)}%`,
    valueBonusCadencia: (percent) => `−${fmt(percent)}%`,
    valueVenda: (valor) => ouro(valor),
    upgradeButton: (custo) => `Melhorar · ${ouro(custo)}`,
    upgrading: "Melhorando…",
    upgradeMax: "Nível máximo",
    upgradeNoGold: (custo) => `Sem ouro para melhorar (${ouro(custo)})`,
    specializeTitle: "Escolha uma especialização",
    specializeButton: (nome, custo) => `${nome} · ${ouro(custo)}`,
    specializing: "Especializando…",
    especializacoes: {
      arqueira_precisa: {
        name: "Arqueira Precisa",
        description: "Muito mais dano e alcance, mantendo a cadência.",
      },
      arqueira_rajada: {
        name: "Arqueira Rajada",
        description: "Dispara bem mais rápido com um pouco menos de dano.",
      },
      morteiro_metralha: {
        name: "Morteiro Metralha",
        description: "Área maior e cadência um pouco melhor.",
      },
      morteiro_pesado: {
        name: "Morteiro Pesado",
        description: "Dano bem maior, porém mais lento.",
      },
      gelo_permafrost: {
        name: "Gelo Permafrost",
        description: "Lentidão de 60% por mais tempo e área maior.",
      },
      gelo_fragmentos: {
        name: "Gelo Fragmentos",
        description: "Muito mais dano mágico, com lentidão e área menores.",
      },
      estandarte_guerra: {
        name: "Estandarte de Guerra",
        description: "Aumenta o bônus de dano das torres no alcance para +55%.",
      },
      estandarte_tambor: {
        name: "Tambor de Marcha",
        description: "+25% de dano e −25% de cadência nas torres no alcance.",
      },
    },
    sellButton: (valor) => `Vender · +${ouro(valor)}`,
    selling: "Vendendo…",
    deselect: "Fechar",
    waveHint:
      "Monte e melhore torres antes de chamar a próxima onda: a simulação inteira roda no servidor.",
    startWaveButton: (onda) => `Iniciar onda ${fmt(onda)}`,
    waveStarting: "Simulando onda…",
    abandonButton: "Abandonar partida",
    abandonConfirm: "Abandonar mesmo? O progresso desta partida é perdido.",
    abandonYes: "Sim, abandonar",
    abandonNo: "Continuar jogando",
    abandoning: "Abandonando…",
    reportTitle: (onda) => `Relatório da onda ${fmt(onda)}`,
    reportAbates: (n) => `${fmt(n)} abates`,
    reportVazamentos: (n) => `${fmt(n)} vazamentos`,
    reportOuro: (valor) => `+${fmt(valor)} de ouro`,
    reportPontuacao: (valor) => `+${fmt(valor)} pts`,
    reportCuras: (n) => `${fmt(n)} de cura`,
    reportInvocacoes: (n) => `${fmt(n)} invocações`,
    reportDano: (valor) => `${fmt(valor)} de dano`,
    reportVictory: "Vitória! Você segurou a fortaleza.",
    reportDefeat: "A fortaleza caiu…",
    reportEventsTitle: "Eventos da onda",
    reportEventsEmpty: "Nenhum evento registrado nesta onda.",
    eventos: {
      abate: (nome, valor) => `${nome} abatido (+${fmt(valor)} pts)`,
      vazamento: (nome) => `${nome} passou pela defesa (−1 de vida)`,
      cura: (nome, valor) => `${nome} curou aliados em ${fmt(valor)}`,
      invocacao: (nome, qtd) => `${fmt(qtd)}× ${nome} invocados pelo chefe`,
    },
    enemies: {
      batedor: "Batedor",
      soldado: "Soldado",
      espectral: "Espectro",
      blindado: "Blindado",
      curandeiro: "Curandeiro",
      brutamontes: "Brutamontes",
      chefe_capitao: "Capitão Batedor",
      chefe_colosso: "Colosso de Pedra",
      chefe_arquimago: "Arquimago da Brasa",
    },
    credits:
      "Sprites CC0 da Kenney (Particle Pack, Foliage Pack e Background Elements) e ícones Lucide. Ouro e torres são internos do jogo; Faíscas só pelas conquistas e pelo prêmio do desafio diário.",
  },
};
