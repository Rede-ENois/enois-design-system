import type { CronicasMessages } from "../../types/messages/cronicas-messages.js";

const fmt = (value: number) => Math.max(0, Math.round(value)).toLocaleString("pt-BR");

function fmtFaiscas(amountMf: number): string {
  const value = Math.max(0, amountMf) / 1000;
  const text = value.toLocaleString("pt-BR", { maximumFractionDigits: 3 });
  return `${text} ${value === 1 ? "faísca" : "faíscas"}`;
}

const ouro = (value: number) => `${fmt(value)} de ouro`;

export const cronicasMessages: CronicasMessages = {
  cronicas: {
    kicker: "Minigames do Énóis",
    title: "Crônicas de Énóis",
    subtitle:
      "Um RPG de turnos: escolha uma classe, explore quatro zonas, vença chefes com padrões próprios, forje equipamentos e resgate Faíscas nas conquistas e na caçada diária.",
    loading: "Abrindo as Crônicas…",
    loadError: "Não foi possível abrir as Crônicas de Énóis agora.",
    retry: "Tentar de novo",
    soundOn: "Desligar som",
    soundOff: "Ligar som",
    backToHub: "Todas as brincadeiras",
    wallet: "Ver carteira",
    startTitle: "Escolha sua classe",
    startHint:
      "Cada classe tem atributos, habilidade e ritmo próprios. Você pode evoluir e trocar de estratégia durante a aventura.",
    startButton: (classe) => `Jogar como ${classe}`,
    starting: "Preparando…",
    attributes: {
      forca: "Força",
      agilidade: "Agilidade",
      intelecto: "Intelecto",
      vitalidade: "Vitalidade",
    },
    classes: {
      guerreiro: {
        name: "Guerreiro",
        description:
          "Linha de frente resistente: muita vida, força e um golpe firme que multiplica o dano físico.",
      },
      arcanista: {
        name: "Arcanista",
        description:
          "Frágil de corpo, mas com mana farta e magia que ignora defesa e esquiva do inimigo.",
      },
      ladino: {
        name: "Ladino",
        description:
          "Ágil e preciso: crítico e esquiva altos, com um golpe que fura metade da defesa.",
      },
    },
    abilities: {
      golpe_firme: {
        name: "Golpe Firme",
        description: "Gasta 3 de mana e causa 1,8× o dano físico contra o inimigo.",
      },
      faisca_arcana: {
        name: "Faísca Arcana",
        description:
          "Gasta 4 de mana e causa dano arcano que ignora defesa e esquiva (sem crítico).",
      },
      punhal_sombrio: {
        name: "Punhal Sombrio",
        description:
          "Gasta 3 de mana e soma a agilidade ao dano, ignorando metade da defesa inimiga.",
      },
    },
    heroTitle: "Sua personagem",
    levelLabel: (nivel, nivelMax) => `Nível ${nivel}/${nivelMax}`,
    xpLabel: (xp, xpProximo) => `${fmt(xp)} / ${fmt(xpProximo)} de XP`,
    xpProgressLabel: "Progresso de experiência",
    hpLabel: "Vida",
    mpLabel: "Mana",
    hpProgressLabel: "Vida da personagem",
    mpProgressLabel: "Mana da personagem",
    hpValue: (hp, max) => `${fmt(hp)} / ${fmt(max)}`,
    mpValue: (mp, max) => `${fmt(mp)} / ${fmt(max)}`,
    pointsAvailable: (pontos) =>
      `${pontos} ${pontos === 1 ? "ponto de atributo" : "pontos de atributo"} para gastar`,
    pointsHint: "Cada ponto aumenta um atributo na hora; escolha com calma.",
    addPoint: (atributo) => `Aumentar ${atributo}`,
    goldLabel: "Ouro",
    goldValue: (valor) => ouro(valor),
    statAtaque: "Ataque",
    statDefesa: "Defesa",
    statCritico: "Crítico",
    statEsquiva: "Esquiva",
    statValue: (valor) => fmt(valor),
    percentValue: (valor) => `${fmt(valor)}%`,
    poisonActive: (turnos, dano) =>
      `Envenenado: ${fmt(dano)} de dano por turno, ${turnos} ${turnos === 1 ? "turno restante" : "turnos restantes"}.`,
    restButton: "Descansar no acampamento",
    resting: "Descansando…",
    restHint: "Fora de expedições, descansar restaura toda a vida e a mana.",
    zonesTitle: "Expedições",
    zonesHint:
      "Cada zona tem três encontros e um chefe. O chefe de uma zona abre a próxima. Você pode apostar ouro interno antes de entrar: vence quem vence o chefe, e perde quem cai ou foge.",
    zoneCleared: "Chefe derrotado",
    zoneLocked: (requisito) => `Bloqueada: derrote ${requisito}`,
    zoneBoss: (nome) => `Chefe: ${nome}`,
    zoneWagerLabel: "Aposta de ouro (opcional)",
    zoneWagerHint: (minimo, maximo) =>
      `Entre ${fmt(minimo)} e ${fmt(maximo)} de ouro, ou deixe 0 para entrar sem risco.`,
    zoneWagerConfirm: (aposta) => `Confirmo o risco: se eu perder ou fugir, perco ${ouro(aposta)}.`,
    zoneWagerPayout: (pagamento) => `Se vencer o chefe, recebo ${ouro(pagamento)} (2× a aposta).`,
    zoneWagerInvalid: {
      confirmacao: "Marque a confirmação de risco para apostar.",
      abaixo_minimo: "A aposta mínima é de 10 de ouro.",
      acima_maximo: "A aposta máxima é de 100 de ouro.",
      sem_ouro: "Você não tem ouro suficiente para essa aposta.",
    },
    zoneStart: "Entrar na zona",
    zoneStarting: "Entrando…",
    zones: {
      clareira: {
        name: "Clareira dos Ecos",
        description:
          "Campo aberto com slimes e javalis. O Guardião do Claro se regenera a cada três turnos.",
      },
      bosque: {
        name: "Bosque Sussurrante",
        description:
          "Lobos que ficam ferozes e aranhas que envenenam. A Loba Alfa entra em fúria abaixo da metade da vida.",
      },
      ruinas: {
        name: "Ruínas de Vhal",
        description:
          "Esqueletos e espectros esquivos. O Golem de Escória anuncia e desfere golpes pesados.",
      },
      forja: {
        name: "Forja Abandonada",
        description:
          "Constructos que se remendam e demônios de brasa. O Senhor da Forja envenena e tem muita vida.",
      },
    },
    combatTitle: "Combate",
    sceneLabel: (classe, inimigo) => `Palco de combate: ${classe} contra ${inimigo}`,
    campSceneLabel: (classe, nivel) => `Acampamento das Crônicas com ${classe} no nível ${nivel}`,
    combatStep: (passo, total) => `Encontro ${passo} de ${total}`,
    combatBossTag: "Chefe da zona",
    combatWager: (aposta) => `Aposta em jogo: ${ouro(aposta)}`,
    enemyIntentLabel: "Próximo turno",
    intents: {
      ataque: "Vai atacar",
      carregando: "Carregando um golpe forte…",
      golpe_pesado: "Golpe pesado chegando!",
      curando: "Vai se curar",
      veneno: "Vai atacar e envenenar",
    },
    behaviors: {
      basico: { name: "Direto", description: "Ataca todo turno sem truques." },
      investida: {
        name: "Investida",
        description: "Avisa quando está carregando e desfere um golpe de 1,8× no turno seguinte.",
      },
      regenerador: {
        name: "Regenerador",
        description: "A cada três turnos cura 10% da vida em vez de atacar.",
      },
      furia: {
        name: "Fúria",
        description: "Abaixo da metade da vida, ataca com 1,5× de força.",
      },
      venenoso: {
        name: "Venenoso",
        description: "A cada dois turnos ataca e aplica veneno (3 de dano por 2 turnos).",
      },
      esquivo: {
        name: "Esquivo",
        description: "Tem 25% de chance de esquivar dos seus ataques.",
      },
    },
    enemyStats: (ataque, defesa) => `Ataque ${fmt(ataque)} · Defesa ${fmt(defesa)}`,
    enemyHpValue: (hp, max) => `${fmt(hp)} / ${fmt(max)}`,
    enemyHpLabel: (nome) => `Vida de ${nome}`,
    enemyFury: "Enfurecido",
    enemyEvasion: "Esquivo",
    enemies: {
      slime_verde: "Slime Verde",
      javali_bravo: "Javali Bravo",
      guardiao_clareira: "Guardião do Claro",
      lobo_cinzento: "Lobo Cinzento",
      aranha_teia: "Aranha Tecelã",
      loba_alfa: "Loba Alfa",
      esqueleto_guardiao: "Esqueleto Guardião",
      espectro_faminto: "Espectro Faminto",
      golem_escoria: "Golem de Escória",
      constructo_falho: "Constructo Falho",
      demonio_brasa: "Demônio de Brasa",
      senhor_forja: "Senhor da Forja",
    },
    actionAttack: "Atacar",
    actionSkill: (nome, custo) => `${nome} · ${fmt(custo)} de mana`,
    actionSkillNoMp: (nome) => `${nome} · sem mana`,
    actionSkillHint: (nome) => `Usar ${nome}`,
    actionDefend: "Defender",
    actionDefendHint: (mp) => `Reduz o próximo dano em 60% e recupera até ${fmt(mp)} de mana.`,
    actionItemLabel: "Usar consumível",
    actionItem: (nome, qtd) => `${nome} (${fmt(qtd)})`,
    actionNoItems: "Nenhum consumível na mochila.",
    actionFlee: "Fugir",
    actionFleeBlocked: "Não dá para fugir de um chefe.",
    acting: "Agindo…",
    combatHint:
      "Escolha uma ação por turno. O inimigo mostra o que pretende fazer no próximo turno.",
    logTitle: "Diário de combate",
    logEmpty: "O combate começa quando você escolhe a primeira ação.",
    events: {
      ataque: (nome, valor, critico) =>
        critico
          ? `Você acerta ${nome} com um crítico de ${fmt(valor)}!`
          : `Você ataca ${nome} e causa ${fmt(valor)} de dano.`,
      esquiva: (nome) => `${nome} esquivou do seu ataque.`,
      habilidade: (nomeHabilidade, valor, critico) =>
        critico
          ? `${nomeHabilidade} acerta em cheio: ${fmt(valor)} de dano crítico!`
          : `${nomeHabilidade} causa ${fmt(valor)} de dano.`,
      danoInimigo: (nome, valor, pesado, furia) =>
        pesado
          ? `${nome} desfere um golpe pesado de ${fmt(valor)} de dano!`
          : furia
            ? `${nome} enfurecido ataca e causa ${fmt(valor)} de dano.`
            : `${nome} ataca e causa ${fmt(valor)} de dano.`,
      defesa: (mp) =>
        mp > 0
          ? `Você se defende e recupera ${fmt(mp)} de mana.`
          : "Você se defende, preparado para o próximo golpe.",
      itemCura: (nome, valor) => `Você usa ${nome} e recupera ${fmt(valor)} de vida.`,
      itemMana: (nome, valor) => `Você usa ${nome} e recupera ${fmt(valor)} de mana.`,
      curaInimigo: (nome, valor) => `${nome} se cura em ${fmt(valor)} de vida.`,
      carregando: (nome) => `${nome} está carregando um golpe forte…`,
      venenoAplicado: (valor) => `Você foi envenenado: ${fmt(valor)} de dano por turno.`,
      venenoDano: (valor) => `O veneno causa ${fmt(valor)} de dano.`,
      vitoria: (nome, xp, ouroGanho) =>
        `Você venceu ${nome}! +${fmt(xp)} de XP e +${ouro(ouroGanho)}.`,
      itemRecebido: (nome) => `Você encontrou ${nome}!`,
      nivel: (nivel) => `Subiu para o nível ${fmt(nivel)}! Vida e mana restauradas.`,
      derrota: "Você caiu em combate e acordou no acampamento com metade da vida.",
      fuga: "Você fugiu da expedição.",
      apostaGanha: (valor) => `Aposta vencida: +${ouro(valor)}.`,
      apostaPerdida: (valor) => `Aposta perdida: −${ouro(valor)}.`,
      inicio: (classe) => `Você começou a aventura como ${classe}.`,
      expedicao: (zona, aposta) =>
        aposta > 0
          ? `Você entrou em ${zona} com uma aposta de ${ouro(aposta)}.`
          : `Você entrou em ${zona}.`,
      encontro: (nome, chefe) =>
        chefe ? `O chefe ${nome} apareceu!` : `${nome} apareceu no caminho.`,
      atributo: (nomeAtributo) => `Você aumentou ${nomeAtributo}.`,
      equipar: (nome) => `Você equipou ${nome}.`,
      desequipar: (nome) => `Você guardou ${nome}.`,
      compra: (nome) => `Você comprou ${nome}.`,
      forja: (nome) => `Você forjou ${nome}.`,
      missao: (nomeMissao, ouroGanho) => `Missão "${nomeMissao}" resgatada: +${ouro(ouroGanho)}.`,
      conquista: (nomeConquista, faiscas) => `Conquista "${nomeConquista}" resgatada: +${faiscas}.`,
      diaria: (faiscas) => `Caçada diária concluída: +${faiscas}.`,
      descanso: "Você descansou no acampamento e recuperou vida e mana.",
    },
    dailyTitle: "Caçada diária",
    dailyHint:
      "Derrote 3 criaturas hoje (em qualquer zona) para resgatar 1 faísca pelo orçamento oficial.",
    dailyProgress: (abates, alvo) => `${fmt(abates)} / ${fmt(alvo)} abates hoje`,
    dailyProgressLabel: "Progresso da caçada diária",
    dailyClaim: (faiscas) => `Resgatar ${faiscas}`,
    dailyIncomplete: "Cace mais criaturas para completar a caçada de hoje.",
    dailyClaimed: "Caçada de hoje já resgatada",
    questsTitle: "Missões",
    questsHint: "Missões pagam ouro e itens internos do jogo; resgate quando concluir.",
    questTypes: { principal: "Principal", secundaria: "Secundária" },
    questProgress: (progresso, alvo) => `${fmt(progresso)} / ${fmt(alvo)}`,
    questReward: (ouroGanho, item) => (item ? `${ouro(ouroGanho)} + ${item}` : ouro(ouroGanho)),
    questClaim: "Resgatar missão",
    questClaiming: "Resgatando…",
    questClaimed: "Missão resgatada",
    questLocked: "Em andamento",
    questProgressLabel: (nome) => `Progresso da missão ${nome}`,
    missions: {
      principal_guardiao: {
        name: "Guardião do Claro",
        description: "Derrote o Guardião do Claro na Clareira dos Ecos.",
      },
      principal_loba: {
        name: "Loba Alfa",
        description: "Derrote a Loba Alfa no Bosque Sussurrante.",
      },
      principal_golem: {
        name: "Golem de Escória",
        description: "Derrote o Golem de Escória nas Ruínas de Vhal.",
      },
      principal_senhor: {
        name: "Senhor da Forja",
        description: "Derrote o Senhor da Forja na Forja Abandonada.",
      },
      secundaria_cacada: {
        name: "Caçada de Aprendiz",
        description: "Derrote 5 criaturas em qualquer zona.",
      },
      secundaria_artesao: {
        name: "Mãos à Forja",
        description: "Forje 1 item em uma receita.",
      },
      secundaria_veterano: {
        name: "Veterano das Crônicas",
        description: "Alcance o nível 5.",
      },
    },
    achievementsTitle: "Conquistas de chefe",
    achievementsHint:
      "Derrotar cada chefe libera uma conquista paga uma vez em Faíscas pelo orçamento oficial (até 10 faíscas por dia, somando a caçada).",
    achievements: {
      conquista_guardiao: {
        name: "Guardião Vencido",
        description: "Derrote o Guardião do Claro.",
      },
      conquista_loba: {
        name: "Alfa Derrubada",
        description: "Derrote a Loba Alfa.",
      },
      conquista_golem: {
        name: "Pedra Quebrada",
        description: "Derrote o Golem de Escória.",
      },
      conquista_senhor: {
        name: "Chama Domada",
        description: "Derrote o Senhor da Forja.",
      },
    },
    faiscas: fmtFaiscas,
    claiming: "Resgatando…",
    claimed: "Resgatado",
    claimReward: (faiscas) => `Resgatar ${faiscas}`,
    rewardLocked: "Bloqueado",
    equipmentTitle: "Equipamento e mochila",
    equipmentHint:
      "Trocar equipamento é livre no acampamento (não durante a expedição). Cada peça soma atributos na hora.",
    slots: { arma: "Arma", armadura: "Armadura", acessorio: "Acessório" },
    emptySlot: "Vazio",
    unequipButton: "Guardar",
    unequipping: "Guardando…",
    inventoryTitle: "Mochila",
    inventoryEmpty: "A mochila está vazia.",
    inventoryQty: (qtd) => `×${fmt(qtd)}`,
    equipButton: "Equipar",
    equipping: "Equipando…",
    itemTypes: {
      arma: "Armas",
      armadura: "Armaduras",
      acessorio: "Acessórios",
      consumivel: "Consumíveis",
      material: "Materiais",
    },
    craftingTitle: "Forja",
    craftingHint: "Transforme materiais e ouro em equipamentos e poções melhores.",
    craftButton: "Forjar",
    crafting: "Forjando…",
    craftUnavailable: "Faltam materiais ou ouro",
    craftGold: (valor) => ouro(valor),
    materialLine: (nome, qtd) => `${nome} ×${fmt(qtd)}`,
    materialsTitle: "Materiais",
    shopTitle: "Loja do acampamento",
    shopHint: "Compre com o ouro interno do jogo. Nada aqui é vendido por Faíscas.",
    buyButton: (preco) => `Comprar · ${ouro(preco)}`,
    buying: "Comprando…",
    shopNoGold: "Ouro insuficiente",
    shopOwned: (qtd) => `Na mochila: ${fmt(qtd)}`,
    priceGold: (valor) => ouro(valor),
    itens: {
      arma_graveto: {
        name: "Graveto de Carvalho",
        description: "Arma inicial simples: +1 de ataque.",
      },
      espada_curta: {
        name: "Espada Curta",
        description: "Lâmina leve e confiável: +3 de ataque.",
      },
      espada_longa: {
        name: "Espada Longa",
        description: "Alcance e corte: +5 de ataque.",
      },
      cajado_arcano: {
        name: "Cajado Arcano",
        description: "Canaliza mana: +3 de ataque e +6 de mana.",
      },
      adagas_sombrias: {
        name: "Adagas Sombrias",
        description: "Pares certeiros: +4 de ataque e +10% de crítico.",
      },
      lamina_forjada: {
        name: "Lâmina Forjada",
        description: "Aço da forja antiga: +8 de ataque e +5% de crítico.",
      },
      armadura_couro: {
        name: "Armadura de Couro",
        description: "Proteção leve: +2 de defesa.",
      },
      cota_malha: {
        name: "Cota de Malha",
        description: "Anéis entrelaçados: +4 de defesa.",
      },
      manto_runico: {
        name: "Manto Rúnico",
        description: "Tecido bordado: +2 de defesa, +8 de vida e +6 de mana.",
      },
      armadura_forjada: {
        name: "Armadura Forjada",
        description: "Placas resistentes: +6 de defesa e +12 de vida.",
      },
      amuleto_faisca: {
        name: "Amuleto de Faísca",
        description: "Pulsa com energia: +8 de mana.",
      },
      anel_vigor: {
        name: "Anel de Vigor",
        description: "Aquece o sangue: +18 de vida.",
      },
      botas_vento: {
        name: "Botas do Vento",
        description: "Passos leves: +5% de crítico e +8% de esquiva.",
      },
      pocao_pequena: {
        name: "Poção Pequena",
        description: "Recupera 15 de vida em combate.",
      },
      pocao_media: {
        name: "Poção Média",
        description: "Recupera 35 de vida em combate.",
      },
      pocao_grande: {
        name: "Poção Grande",
        description: "Recupera 70 de vida em combate.",
      },
      tonico_mana: {
        name: "Tônico de Mana",
        description: "Recupera 8 de mana em combate.",
      },
      fibra_vegetal: {
        name: "Fibra Vegetal",
        description: "Material comum da clareira.",
      },
      pele_curtida: {
        name: "Pele Curtida",
        description: "Couro bruto de javalis e lobos.",
      },
      broto_radiante: {
        name: "Broto Radiante",
        description: "Broto luminoso do Guardião do Claro.",
      },
      teia_seda: {
        name: "Teia de Seda",
        description: "Fio resistente da Aranha Tecelã.",
      },
      juba_alfa: {
        name: "Juba Alfa",
        description: "Troféu da Loba Alfa.",
      },
      osso_antigo: {
        name: "Osso Antigo",
        description: "Relíquia das Ruínas de Vhal.",
      },
      essencia_arcana: {
        name: "Essência Arcana",
        description: "Ectoplasma do Espectro Faminto.",
      },
      nucleo_golem: {
        name: "Núcleo de Golem",
        description: "Coração pétreo do Golem de Escória.",
      },
      lingote_escoria: {
        name: "Lingote de Escória",
        description: "Metal bruto da Forja Abandonada.",
      },
      nucleo_brasa: {
        name: "Núcleo de Brasa",
        description: "Brasa viva do Demônio de Brasa.",
      },
      coracao_forja: {
        name: "Coração da Forja",
        description: "Relíquia flamejante do Senhor da Forja.",
      },
    },
    credits:
      "Palco 2D com sprites CC0 da Kenney (Micro Roguelike, Roguelike/RPG pack, Roguelike Characters, Tiny Town, Background Elements, Foliage Pack, Particle Pack e Smoke Particles) e ícones Lucide. Ouro, itens e materiais são recursos internos do jogo; Faíscas só pelas conquistas e caçada diária.",
  },
};
