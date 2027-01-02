import { useState } from "react";

import type { Meta, StoryObj } from "@storybook/react-vite";

import type { DailyShareStatus } from "../../types/domain/games/daily-share-status.js";
import type { PescariaState } from "../../types/domain/games/pescaria-state.js";

import { CronicasRpg } from "./cronicas/cronicas.js";
import { DailyBlocks } from "./daily/daily-blocks.js";
import { DailyGamesPanel } from "./daily/daily-games-panel.js";
import { DailyMaze } from "./daily/daily-maze.js";
import { DailyWord } from "./daily/daily-word.js";
import { ExperienciasLoja } from "./experiencias-loja/experiencias-loja.js";
import { FortalezaDefense } from "./fortaleza/fortaleza.js";
import { GameAnalyticsCard } from "./game-analytics-card.js";
import { GameCommentsSection } from "./game-comments-section.js";
import { GameDetail } from "./game-detail.js";
import { GamePlayer } from "./game-player.js";
import { GameReviewsSection } from "./game-reviews-section.js";
import { GameStatsLine } from "./game-stats-line.js";
import { MinaIdle } from "./mina/mina.js";
import { PescariaBolso } from "./pescaria/pescaria.js";
import { TavernaIdle } from "./taverna/taverna.js";
import { TodayGamesCard } from "./today-games-card.js";

const meta: Meta = {
  title: "Domain/Games",
};

export default meta;

const game = {
  id: "g1",
  username: "estudio-pixel",
  title: "Corrida no Cerrado",
  description: "Um corredor infinito entre ipês e lobos-guará.",
  cover: null,
  url: "https://jogo.exemplo.com/",
  status: "PUBLISHED",
  genres: ["Ação", "Corrida"],
  languages: ["Português"],
  controls: "Setas ou toque",
  requirements: null,
  contentWarnings: null,
  stage: "EARLY_ACCESS",
  distribution: "FREE",
  priceCoins: 0,
  version: "1.2",
  mediaIds: [],
};

const ranking = {
  loading: false,
  error: false,
  onRetry: () => {},
  items: [
    {
      username: "ana",
      name: "Ana Lima",
      href: "#",
      attempts: 3,
      elapsedMillis: 41200,
      moves: 52,
      score: 1240,
      lines: 10,
    },
  ],
};

const noop = () => {};

export const Detail: StoryObj = {
  render: () => (
    <GameDetail
      notFound={false}
      game={game}
      username="estudio-pixel"
      gamesHref="#"
      developerHref="#"
      owned
      favorited={false}
      favoriteDisabled={false}
      onToggleFavorite={noop}
      onShare={noop}
      onEdit={noop}
      onNewUpdate={noop}
      renderBannerFrame={() => null}
      accountChanged={false}
      player={
        <GamePlayer
          url={game.url}
          title={game.title}
          stats={<GameStatsLine plays={12} players={5} favorites={3} />}
        />
      }
      spend={null}
      spendPending={false}
      onSpendDismiss={noop}
      onSpendConfirm={noop}
      achievement={null}
      achievementPending={false}
      onAchievementDismiss={noop}
      onAchievementPublish={noop}
      reviews={
        <GameReviewsSection
          data={{ average: 4.5, count: 2, items: [] }}
          loading={false}
          viewerId="u2"
          ownerId="u1"
          onSave={noop}
          onRemove={async () => {}}
        />
      }
      comments={
        <GameCommentsSection
          data={{ count: 0, items: [] }}
          loading={false}
          viewerId={null}
          ownerId="u1"
          onAdd={async () => {}}
          onRemove={noop}
        />
      }
      updates={[
        { id: "u1", title: "Versão 1.2 no ar", version: "1.2", dateLabel: "20 de outubro de 2026" },
      ]}
    />
  ),
};

export const TodayCard: StoryObj = {
  render: () => (
    <div className="max-w-xs">
      <TodayGamesCard
        loading={false}
        games={[{ id: "g1", title: game.title, url: game.url, players: 8, href: "#" }]}
      />
    </div>
  ),
};

export const DetailLinkConsent: StoryObj = {
  render: () => (
    <GameDetail
      notFound={false}
      game={game}
      username="estudio-pixel"
      gamesHref="#"
      developerHref="#"
      owned
      favorited={false}
      favoriteDisabled={false}
      onToggleFavorite={noop}
      onShare={noop}
      onEdit={noop}
      onNewUpdate={noop}
      renderBannerFrame={() => null}
      accountChanged={false}
      player={<GamePlayer url={game.url} title={game.title} />}
      spend={null}
      spendPending={false}
      onSpendDismiss={noop}
      onSpendConfirm={noop}
      achievement={null}
      achievementPending={false}
      onAchievementDismiss={noop}
      onAchievementPublish={noop}
      linkPrompt
      linkPending={false}
      onLinkAccept={noop}
      onLinkDismiss={noop}
      linkedGames={[
        { id: "g1", title: game.title, slug: "corrida", cover: null, url: game.url },
        {
          id: "g2",
          title: "Mina de Ouro",
          slug: "mina",
          cover: null,
          url: "https://jogo.exemplo.com/mina",
        },
      ]}
      linkedGamesLoading={false}
      linkedGamesBusy={false}
      onUnlinkGame={noop}
      reviews={null}
      comments={null}
      updates={[]}
    />
  ),
};

export const Analytics: StoryObj = {
  render: function AnalyticsStory() {
    const [days, setDays] = useState(7);

    return (
      <GameAnalyticsCard
        days={days}
        onDaysChange={setDays}
        loading={false}
        error={false}
        data={{
          plays: 40,
          players: 21,
          favorites: 6,
          updates: 1,
          series: Array.from({ length: days }, (_, i) => ({
            date: `2026-10-${String(i + 1).padStart(2, "0")}`,
            pageViews: (i * 7) % 13,
            plays: i % 4,
            players: i % 3,
          })),
        }}
      />
    );
  },
};

export const DailyPanel: StoryObj = {
  render: () => (
    <DailyGamesPanel
      wordsStatus="WON"
      mazeStatus="IN_PROGRESS"
      communityHref="#"
      prizes={[{ label: "1º lugar", amountLabel: "50" }]}
      words={
        <DailyWord
          loading={false}
          loadError={false}
          onRetryLoad={noop}
          canTogglePrevious={false}
          showPrevious={false}
          onTogglePrevious={noop}
          state={{
            date: "2026-10-26",
            status: "IN_PROGRESS",
            streak: 2,
            guesses: [
              { word: "TURMA", marks: ["CORRECT", "ABSENT", "PRESENT", "ABSENT", "ABSENT"] },
            ],
          }}
          onStart={noop}
          startPending={false}
          startError={false}
          draft="VI"
          shakeRow={null}
          lastConfirmedRow={null}
          localError={null}
          guessPending={false}
          onKey={noop}
          stats={{
            played: 4,
            won: 3,
            currentStreak: 2,
            maxStreak: 3,
            distribution: { 3: 2, 4: 1 },
          }}
          statsOpen={false}
          onStatsOpenChange={noop}
          onShare={noop}
          ranking={ranking}
        />
      }
      maze={
        <DailyMaze
          loading={false}
          loadError={false}
          onRetryLoad={noop}
          canTogglePrevious={false}
          showPrevious={false}
          onTogglePrevious={noop}
          state={{
            date: "2026-10-26",
            status: "NOT_STARTED",
            passages: null,
            position: 0,
            moves: 0,
            startedAt: null,
            completedAt: null,
          }}
          onStart={noop}
          startPending={false}
          startError={false}
          movePending={false}
          moveFailed={false}
          moveErrorMessage={null}
          onMove={noop}
          ranking={ranking}
        />
      }
    />
  ),
};

const challenge = {
  loading: false,
  loadError: false,
  onRetryLoad: noop,
  canTogglePrevious: false,
  showPrevious: false,
  onTogglePrevious: noop,
  onStart: noop,
  startPending: false,
  startError: false,
};

const wordStats = {
  played: 5,
  won: 4,
  currentStreak: 3,
  maxStreak: 3,
  distribution: { 3: 2, 4: 2 },
};

/** Finished word with the share button; clicking it shows the polite "copied" line. */
export const DailyWordShare: StoryObj = {
  render: function Render() {
    const [status, setStatus] = useState<DailyShareStatus>("idle");
    return (
      <DailyWord
        {...challenge}
        state={{
          date: "2026-10-30",
          status: "WON",
          streak: 3,
          guesses: [
            { word: "TURMA", marks: ["CORRECT", "ABSENT", "PRESENT", "ABSENT", "ABSENT"] },
            { word: "TRENS", marks: ["CORRECT", "CORRECT", "ABSENT", "ABSENT", "PRESENT"] },
            { word: "TROCA", marks: ["CORRECT", "CORRECT", "CORRECT", "CORRECT", "CORRECT"] },
          ],
        }}
        draft=""
        shakeRow={null}
        lastConfirmedRow={null}
        localError={null}
        guessPending={false}
        onKey={noop}
        stats={wordStats}
        statsOpen={false}
        onStatsOpenChange={noop}
        onShare={() => setStatus("copied")}
        shareStatus={status}
        ranking={ranking}
      />
    );
  },
};

/** Maze exit found, share already sent through the native sheet. */
export const DailyMazeShared: StoryObj = {
  render: () => (
    <DailyMaze
      {...challenge}
      state={{
        date: "2026-10-30",
        status: "WON",
        passages: null,
        position: 80,
        moves: 42,
        startedAt: "2026-10-30T12:00:00.000Z",
        completedAt: "2026-10-30T12:00:37.400Z",
      }}
      movePending={false}
      moveFailed={false}
      moveErrorMessage={null}
      onMove={noop}
      ranking={ranking}
      onShare={noop}
      shareStatus="shared"
    />
  ),
};

/** Blocks result when sharing failed: calm muted line, no error toast. */
export const DailyBlocksShareError: StoryObj = {
  render: () => (
    <DailyBlocks
      {...challenge}
      state={{ date: "2026-10-30", status: "WON" }}
      game={null}
      official={{
        date: "2026-10-30",
        status: "WON",
        score: 1240,
        lines: 10,
        actions: 312,
        board: Array.from({ length: 20 }, () => ".........."),
        activeCells: [],
        nextCells: [],
        pieces: [],
        rulesVersion: 1,
      }}
      pendingCount={0}
      syncError={null}
      onAction={noop}
      onRetrySync={noop}
      boardRef={{ current: null }}
      ranking={ranking}
      onShare={noop}
      shareStatus="error"
    />
  ),
};

export const Taverna: StoryObj = {
  render: () => (
    <TavernaIdle
      loading={false}
      loadError={false}
      onRetryLoad={noop}
      pendingAction={null}
      actionError={null}
      soundEnabled
      onToggleSound={noop}
      backHref="#"
      walletHref="#"
      walletLabel="12 faíscas 345 fagulhas"
      onImprove={noop}
      onHire={noop}
      onClaim={noop}
      state={{
        game: "taverna",
        version: 3,
        servidorEm: 1_700_000_000_000,
        ultimaSincronizacao: 1_700_000_000_000,
        moedas: 500,
        moedasPorHora: 236,
        reputacao: 12,
        reputacaoPorHora: 12,
        producaoLimitadaOffline: false,
        melhorias: [
          { id: "mesas", nivel: 2, nivelMax: 25, proximoCusto: 24, producaoPorHora: 120 },
          { id: "cozinha", nivel: 1, nivelMax: 20, proximoCusto: 68, producaoPorHora: 45 },
          { id: "adega", nivel: 20, nivelMax: 20, proximoCusto: null, producaoPorHora: 600 },
        ],
        funcionarios: [
          {
            id: "criado",
            contratado: false,
            custo: 120,
            requisitoMelhoria: null,
            requisitoNivel: null,
            bonusProducaoPercentual: 15,
            bonusReputacaoPorHora: 0,
          },
          {
            id: "cozinheira",
            contratado: false,
            custo: 260,
            requisitoMelhoria: "cozinha",
            requisitoNivel: 2,
            bonusProducaoPercentual: 25,
            bonusReputacaoPorHora: 0,
          },
          {
            id: "bardo",
            contratado: false,
            custo: 600,
            requisitoMelhoria: "mesas",
            requisitoNivel: 3,
            bonusProducaoPercentual: 10,
            bonusReputacaoPorHora: 2,
          },
        ],
        receitas: [
          {
            id: "sopa_raizes",
            desbloqueada: true,
            requisitoCozinha: 1,
            bonusProducaoPercentual: 5,
          },
          {
            id: "ensopado_viajante",
            desbloqueada: false,
            requisitoCozinha: 3,
            bonusProducaoPercentual: 5,
          },
          {
            id: "assado_casa",
            desbloqueada: false,
            requisitoCozinha: 5,
            bonusProducaoPercentual: 5,
          },
        ],
        dia: "2027-01-02",
        objetivos: [
          {
            id: "melhorias",
            progresso: 1,
            alvo: 2,
            recompensaMf: 2000,
            concluido: false,
            resgatado: false,
          },
          {
            id: "moedas",
            progresso: 300,
            alvo: 300,
            recompensaMf: 2000,
            concluido: true,
            resgatado: false,
          },
          {
            id: "reputacao",
            progresso: 4,
            alvo: 4,
            recompensaMf: 1000,
            concluido: true,
            resgatado: true,
          },
        ],
      }}
    />
  ),
};

export const Loja: StoryObj = {
  render: () => (
    <ExperienciasLoja
      loading={false}
      loadError={false}
      onRetryLoad={noop}
      walletHref="#"
      walletLabel="12 faíscas 345 fagulhas"
      onBuy={noop}
      items={[
        {
          id: "taverna_balcao_carvalho",
          name: "Balcão de Carvalho",
          description: "Deixa o balcão da taverna com acabamento em madeira nobre.",
          priceLabel: "15 faíscas",
          owned: false,
        },
        {
          id: "taverna_luminaria",
          name: "Luminária de Ferro",
          description: "Luz quente para o salão.",
          priceLabel: "10 faíscas",
          owned: true,
        },
      ]}
    />
  ),
};

export const Mina: StoryObj = {
  render: () => (
    <MinaIdle
      loading={false}
      loadError={false}
      onRetryLoad={noop}
      pendingAction={null}
      actionError={null}
      soundEnabled
      onToggleSound={noop}
      backHref="#"
      walletHref="#"
      walletLabel="12 faíscas 345 fagulhas"
      onMine={noop}
      onHitBoss={noop}
      onImprove={noop}
      onDig={noop}
      onClaim={noop}
      state={{
        game: "mina",
        version: 3,
        servidorEm: 1_700_000_000_000,
        ultimaSincronizacao: 1_700_000_000_000,
        minerio: 100,
        minerioPorHora: 180,
        cristais: 1,
        profundidade: 4,
        profundidadeMax: 50,
        poderPorClique: 2,
        bonusPercentual: 105,
        producaoLimitadaOffline: false,
        chefeHp: 75,
        chefeMaxHp: 125,
        melhorias: [
          {
            id: "picareta",
            nivel: 2,
            nivelMax: 20,
            proximoCusto: 23,
            usaCristais: false,
            desbloqueada: true,
            requisitoProfundidade: 0,
            producaoPorHora: 0,
          },
          {
            id: "aprendiz",
            nivel: 1,
            nivelMax: 25,
            proximoCusto: 47,
            usaCristais: false,
            desbloqueada: true,
            requisitoProfundidade: 0,
            producaoPorHora: 180,
          },
          {
            id: "duende",
            nivel: 0,
            nivelMax: 15,
            proximoCusto: 300,
            usaCristais: false,
            desbloqueada: false,
            requisitoProfundidade: 5,
            producaoPorHora: 0,
          },
          {
            id: "forja",
            nivel: 0,
            nivelMax: 10,
            proximoCusto: 1,
            usaCristais: true,
            desbloqueada: true,
            requisitoProfundidade: 0,
            producaoPorHora: 0,
          },
        ],
        reliquias: ["reliquia_5"],
        marcos: [
          {
            id: "profundidade_5",
            profundidade: 5,
            recompensaMf: 2000,
            alcancado: true,
            resgatado: false,
          },
          {
            id: "profundidade_10",
            profundidade: 10,
            recompensaMf: 3000,
            alcancado: false,
            resgatado: false,
          },
          {
            id: "profundidade_20",
            profundidade: 20,
            recompensaMf: 5000,
            alcancado: false,
            resgatado: true,
          },
        ],
      }}
    />
  ),
};

const CRONICAS_STATE = {
  game: "cronicas" as const,
  version: 3,
  servidorEm: 1_700_000_000_000,
  classe: "guerreiro" as const,
  iniciado: true,
  nivel: 2,
  nivelMax: 20,
  xp: 15,
  xpProximo: 75,
  pontosAtributo: 1,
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
    { id: "pocao_pequena" as const, qtd: 2 },
    { id: "espada_curta" as const, qtd: 1 },
    { id: "pele_curtida" as const, qtd: 2 },
    { id: "teia_seda" as const, qtd: 1 },
  ],
  habilidades: [{ id: "golpe_firme" as const, custoMp: 3 }],
  zonas: [
    {
      id: "clareira" as const,
      desbloqueada: true,
      chefeDerrotado: true,
      requisitoChefeId: null,
      chefeId: "guardiao_clareira" as const,
    },
    {
      id: "bosque" as const,
      desbloqueada: true,
      chefeDerrotado: false,
      requisitoChefeId: "guardiao_clareira" as const,
      chefeId: "loba_alfa" as const,
    },
    {
      id: "ruinas" as const,
      desbloqueada: false,
      chefeDerrotado: false,
      requisitoChefeId: "loba_alfa" as const,
      chefeId: "golem_escoria" as const,
    },
    {
      id: "forja" as const,
      desbloqueada: false,
      chefeDerrotado: false,
      requisitoChefeId: "golem_escoria" as const,
      chefeId: "senhor_forja" as const,
    },
  ],
  expedicao: null,
  veneno: null,
  missoes: [
    {
      id: "principal_guardiao" as const,
      tipo: "principal" as const,
      progresso: 1,
      alvo: 1,
      concluida: true,
      resgatada: false,
      recompensaOuro: 30,
      recompensaItemId: "pocao_pequena" as const,
      recompensaItemQtd: 1,
    },
    {
      id: "secundaria_cacada" as const,
      tipo: "secundaria" as const,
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
      id: "conquista_guardiao" as const,
      recompensaMf: 2000,
      alcancada: true,
      resgatada: false,
    },
    {
      id: "conquista_loba" as const,
      recompensaMf: 2000,
      alcancada: false,
      resgatada: false,
    },
  ],
  receitas: [
    {
      id: "receita_cota_malha" as const,
      itemId: "cota_malha" as const,
      ouro: 25,
      materiais: [
        { id: "pele_curtida" as const, qtd: 2 },
        { id: "teia_seda" as const, qtd: 1 },
      ],
      disponivel: true,
    },
  ],
  loja: [
    { id: "espada_curta" as const, precoOuro: 30 },
    { id: "pocao_pequena" as const, precoOuro: 8 },
  ],
  diaria: {
    dia: "2027-01-10",
    abates: 2,
    alvo: 3,
    concluida: false,
    resgatada: false,
    recompensaMf: 1000,
  },
  log: [],
};

export const Cronicas: StoryObj = {
  render: () => (
    <CronicasRpg
      loading={false}
      loadError={false}
      onRetryLoad={noop}
      pendingAction={null}
      actionError={null}
      soundEnabled
      onToggleSound={noop}
      backHref="#"
      walletHref="#"
      walletLabel="12 faíscas"
      onStart={noop}
      onSpendAttribute={noop}
      onStartExpedition={noop}
      onAction={noop}
      onRest={noop}
      onEquip={noop}
      onUnequip={noop}
      onBuy={noop}
      onCraft={noop}
      onClaimMission={noop}
      onClaimAchievement={noop}
      onClaimDaily={noop}
      state={CRONICAS_STATE}
    />
  ),
};

export const CronicasCombate: StoryObj = {
  render: () => (
    <CronicasRpg
      loading={false}
      loadError={false}
      onRetryLoad={noop}
      pendingAction={null}
      actionError={null}
      soundEnabled
      onToggleSound={noop}
      backHref="#"
      walletHref="#"
      walletLabel="12 faíscas"
      onStart={noop}
      onSpendAttribute={noop}
      onStartExpedition={noop}
      onAction={noop}
      onRest={noop}
      onEquip={noop}
      onUnequip={noop}
      onBuy={noop}
      onCraft={noop}
      onClaimMission={noop}
      onClaimAchievement={noop}
      onClaimDaily={noop}
      state={{
        ...CRONICAS_STATE,
        version: 4,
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
            critico: false,
            esquiva: false,
            ref: "ataque",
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
        ],
      }}
    />
  ),
};

const FORTALEZA_MAPA_BASE = {
  id: "vau_do_rio" as const,
  ondas: 12,
  vidaBase: 20,
  ouroBase: 120,
  colunas: 9,
  linhas: 9,
  caminho: [
    { x: 0, y: 1 },
    { x: 1, y: 1 },
    { x: 2, y: 1 },
    { x: 3, y: 1 },
    { x: 3, y: 2 },
    { x: 3, y: 3 },
  ],
};

const FORTALEZA_STATE = {
  game: "fortaleza" as const,
  version: 3,
  servidorEm: 1_700_000_000_000,
  situacao: "ocioso" as const,
  partida: null,
  ultimoResultado: {
    mapa: "vau_do_rio" as const,
    dificuldade: "normal" as const,
    modo: "campanha" as const,
    pontuacao: 640,
    ondas: 12,
    ondasTotais: 12,
    vida: 14,
    vitoria: true,
    recorde: true,
  },
  mapas: [
    FORTALEZA_MAPA_BASE,
    { ...FORTALEZA_MAPA_BASE, id: "serpentina" as const, ondas: 14, vidaBase: 18, ouroBase: 130 },
    {
      ...FORTALEZA_MAPA_BASE,
      id: "ultima_muralha" as const,
      ondas: 15,
      vidaBase: 16,
      ouroBase: 140,
    },
  ],
  desafio: {
    dia: "2027-01-10",
    mapa: "serpentina" as const,
    dificuldade: "normal" as const,
    ondas: 8,
    entradaMf: 1000,
    premioMf: 2000,
    entradaPaga: false,
    venceu: false,
    resgatado: false,
  },
  conquistas: [
    {
      id: "conquista_onda_10" as const,
      recompensaMf: 1000,
      alcancada: true,
      resgatada: false,
    },
    {
      id: "conquista_vitoria_vau" as const,
      recompensaMf: 2000,
      alcancada: true,
      resgatada: false,
    },
    {
      id: "conquista_vitoria_serpentina" as const,
      recompensaMf: 2000,
      alcancada: false,
      resgatada: false,
    },
    {
      id: "conquista_vitoria_muralha" as const,
      recompensaMf: 2000,
      alcancada: false,
      resgatada: false,
    },
    {
      id: "conquista_lenda" as const,
      recompensaMf: 1000,
      alcancada: false,
      resgatada: false,
    },
  ],
  melhorOnda: 12,
};

const FORTALEZA_RANKING = {
  mapa: "vau_do_rio" as const,
  dificuldade: "normal" as const,
  entries: [
    { rank: 1, username: "ana", name: "Ana", pontuacao: 980, ondas: 12, vitoria: true },
    { rank: 2, username: "bruno", name: "Bruno", pontuacao: 640, ondas: 12, vitoria: true },
  ],
};

export const Fortaleza: StoryObj = {
  render: () => (
    <FortalezaDefense
      loading={false}
      loadError={false}
      onRetryLoad={noop}
      pendingAction={null}
      actionError={null}
      soundEnabled
      onToggleSound={noop}
      backHref="#"
      walletHref="#"
      walletLabel="12 faíscas"
      ranking={FORTALEZA_RANKING}
      rankingLoading={false}
      onRankingSelect={noop}
      onStart={noop}
      onStartChallenge={noop}
      onBuild={noop}
      onUpgrade={noop}
      onSpecialize={noop}
      onSell={noop}
      onStartWave={noop}
      onAbandon={noop}
      onClaimAchievement={noop}
      onClaimChallenge={noop}
      state={FORTALEZA_STATE}
    />
  ),
};

export const FortalezaBatalha: StoryObj = {
  render: () => (
    <FortalezaDefense
      loading={false}
      loadError={false}
      onRetryLoad={noop}
      pendingAction={null}
      actionError={null}
      soundEnabled
      onToggleSound={noop}
      backHref="#"
      walletHref="#"
      walletLabel="12 faíscas"
      onStart={noop}
      onStartChallenge={noop}
      onBuild={noop}
      onUpgrade={noop}
      onSpecialize={noop}
      onSell={noop}
      onStartWave={noop}
      onAbandon={noop}
      onClaimAchievement={noop}
      onClaimChallenge={noop}
      report={{
        onda: 4,
        abates: 12,
        vazamentos: 1,
        ouroGanho: 96,
        pontuacaoGanha: 185,
        danoTotal: 1840,
        curas: 20,
        invocacoes: 0,
        vidaRestante: 19,
        ondaConcluida: true,
        vitoria: false,
        derrota: false,
        eventos: [
          { tick: 14, tipo: "abate", ref: "batedor", valor: 10 },
          { tick: 32, tipo: "cura", ref: "curandeiro", valor: 10 },
          { tick: 48, tipo: "vazamento", ref: "soldado", valor: 1 },
        ],
      }}
      state={{
        ...FORTALEZA_STATE,
        version: 5,
        situacao: "ativa",
        partida: {
          mapa: "vau_do_rio",
          dificuldade: "normal",
          modo: "campanha",
          vida: 19,
          vidaMax: 20,
          ouro: 165,
          onda: 4,
          ondasTotais: 12,
          proximaOnda: 5,
          pontuacao: 420,
          entradaPaga: false,
          torres: [
            {
              id: 1,
              tipo: "arqueira",
              x: 2,
              y: 2,
              nivel: 2,
              nivelMax: 3,
              especializacao: null,
              custoMelhoria: 70,
              custoEspecializacao: null,
              especializacoesDisponiveis: [],
              dano: 19,
              tipoDano: "fisico",
              cadenciaTicks: 8,
              alcance: 27,
              areaRaio: 0,
              slowPercent: 0,
              bonusDanoPercent: 0,
              bonusCadenciaPercent: 0,
              vendaValor: 57,
            },
            {
              id: 2,
              tipo: "estandarte",
              x: 4,
              y: 2,
              nivel: 1,
              nivelMax: 3,
              especializacao: null,
              custoMelhoria: 55,
              custoEspecializacao: null,
              especializacoesDisponiveis: [],
              dano: 0,
              tipoDano: "suporte",
              cadenciaTicks: 0,
              alcance: 25,
              areaRaio: 0,
              slowPercent: 0,
              bonusDanoPercent: 20,
              bonusCadenciaPercent: 0,
              vendaValor: 42,
            },
          ],
        },
      }}
    />
  ),
};

const PESCARIA_STATE: PescariaState = {
  game: "pescaria",
  version: 6,
  servidorEm: 1_700_000_000_000,
  situacao: "ocioso",
  lance: null,
  ultimoResultado: {
    desfecho: "capturado",
    peixeId: "dourado_do_rio",
    raridade: "epica",
    tamanhoCm: 82,
    qualidade: "perfeito",
    valorMf: 1125,
    conchas: 42,
    xp: 56,
    recorde: true,
    novoNoLivro: true,
    desafio: false,
  },
  locais: [
    {
      id: "lago_tranquilo",
      nivelRequerido: 1,
      desbloqueado: true,
      especies: ["lambari_prateado", "traira_pintada", "tilapia_do_lago", "pirarucu_dourado"],
    },
    {
      id: "rio_serpentino",
      nivelRequerido: 3,
      desbloqueado: true,
      especies: ["pacu_do_rio", "pintado", "dourado_do_rio", "surubim_lendario"],
    },
    {
      id: "mare_profundo",
      nivelRequerido: 5,
      desbloqueado: false,
      especies: ["robalo_prateado", "badejo", "garoupa_azul", "peixe_espada"],
    },
  ],
  equipamentos: [
    {
      id: "vara_bambu",
      categoria: "vara",
      tier: 1,
      custoConchas: 0,
      owned: true,
      percentual: 100,
      vazioPermille: 0,
    },
    {
      id: "vara_fibra",
      categoria: "vara",
      tier: 2,
      custoConchas: 120,
      owned: true,
      percentual: 125,
      vazioPermille: 0,
    },
    {
      id: "vara_mestre",
      categoria: "vara",
      tier: 3,
      custoConchas: 360,
      owned: false,
      percentual: 150,
      vazioPermille: 0,
    },
    {
      id: "linha_comum",
      categoria: "linha",
      tier: 1,
      custoConchas: 0,
      owned: true,
      percentual: 100,
      vazioPermille: 0,
    },
    {
      id: "linha_resistente",
      categoria: "linha",
      tier: 2,
      custoConchas: 90,
      owned: true,
      percentual: 120,
      vazioPermille: 0,
    },
    {
      id: "linha_fluor",
      categoria: "linha",
      tier: 3,
      custoConchas: 280,
      owned: false,
      percentual: 140,
      vazioPermille: 0,
    },
    {
      id: "isca_massa",
      categoria: "isca",
      tier: 1,
      custoConchas: 0,
      owned: true,
      percentual: 100,
      vazioPermille: 120,
    },
    {
      id: "isca_camarao",
      categoria: "isca",
      tier: 2,
      custoConchas: 100,
      owned: true,
      percentual: 160,
      vazioPermille: 80,
    },
    {
      id: "isca_lendaria",
      categoria: "isca",
      tier: 3,
      custoConchas: 320,
      owned: false,
      percentual: 240,
      vazioPermille: 40,
    },
  ],
  jogador: {
    nivel: 4,
    xp: 320,
    xpNivelAtual: 270,
    xpProximoNivel: 450,
    conchas: 245,
    totalCapturas: 14,
    especiesDescobertas: 5,
    especiesTotal: 12,
  },
  saco: [
    {
      id: 21,
      peixeId: "dourado_do_rio",
      raridade: "epica",
      tamanhoCm: 82,
      qualidade: "perfeito",
      valorMf: 1125,
      conchas: 42,
      xp: 56,
      capturadoEm: 1_700_000_000_000,
      desafio: false,
    },
    {
      id: 22,
      peixeId: "traira_pintada",
      raridade: "comum",
      tamanhoCm: 44,
      qualidade: "bom",
      valorMf: 218,
      conchas: 7,
      xp: 14,
      capturadoEm: 1_700_000_100_000,
      desafio: false,
    },
  ],
  sacoCapacidade: 20,
  livro: [
    {
      peixeId: "lambari_prateado",
      capturado: true,
      quantidade: 4,
      maiorCm: 15,
      primeiraEm: 1_699_000_000_000,
    },
    {
      peixeId: "traira_pintada",
      capturado: true,
      quantidade: 3,
      maiorCm: 44,
      primeiraEm: 1_699_100_000_000,
    },
    {
      peixeId: "tilapia_do_lago",
      capturado: true,
      quantidade: 1,
      maiorCm: 33,
      primeiraEm: 1_699_200_000_000,
    },
    { peixeId: "pirarucu_dourado", capturado: false, quantidade: 0, maiorCm: 0, primeiraEm: null },
    {
      peixeId: "pacu_do_rio",
      capturado: true,
      quantidade: 2,
      maiorCm: 36,
      primeiraEm: 1_699_300_000_000,
    },
    {
      peixeId: "pintado",
      capturado: true,
      quantidade: 1,
      maiorCm: 62,
      primeiraEm: 1_699_400_000_000,
    },
    {
      peixeId: "dourado_do_rio",
      capturado: true,
      quantidade: 1,
      maiorCm: 82,
      primeiraEm: 1_700_000_000_000,
    },
    { peixeId: "surubim_lendario", capturado: false, quantidade: 0, maiorCm: 0, primeiraEm: null },
    { peixeId: "robalo_prateado", capturado: false, quantidade: 0, maiorCm: 0, primeiraEm: null },
    { peixeId: "badejo", capturado: false, quantidade: 0, maiorCm: 0, primeiraEm: null },
    { peixeId: "garoupa_azul", capturado: false, quantidade: 0, maiorCm: 0, primeiraEm: null },
    { peixeId: "peixe_espada", capturado: false, quantidade: 0, maiorCm: 0, primeiraEm: null },
  ],
  desafio: {
    dia: "2027-01-10",
    localId: "lago_tranquilo",
    alvoId: "pirarucu_dourado",
    tentativasMax: 3,
    entradaMf: 1000,
    premioMf: 2000,
    entradaPaga: false,
    venceu: false,
    resgatado: false,
    ativo: false,
    tentativasRestantes: 0,
  },
  conquistas: [
    { id: "conquista_primeira_pescaria", recompensaMf: 1000, alcancada: true, resgatada: true },
    { id: "conquista_5_especies", recompensaMf: 1000, alcancada: true, resgatada: false },
    { id: "conquista_10_especies", recompensaMf: 1000, alcancada: false, resgatada: false },
    { id: "conquista_lendario", recompensaMf: 2000, alcancada: false, resgatada: false },
    { id: "conquista_livro_completo", recompensaMf: 1000, alcancada: false, resgatada: false },
  ],
};

const PESCARIA_RANKING = {
  entries: [
    { rank: 1, username: "ana", name: "Ana", pontuacao: 912, especies: 9, capturas: 21, nivel: 7 },
    {
      rank: 2,
      username: "bruno",
      name: "Bruno",
      pontuacao: 640,
      especies: 7,
      capturas: 14,
      nivel: 5,
    },
  ],
};

export const Pescaria: StoryObj = {
  render: () => (
    <PescariaBolso
      loading={false}
      loadError={false}
      onRetryLoad={noop}
      state={PESCARIA_STATE}
      pendingAction={null}
      actionError={null}
      soundEnabled
      onToggleSound={noop}
      backHref="#"
      walletHref="#"
      walletLabel="12 faíscas"
      ranking={PESCARIA_RANKING}
      rankingLoading={false}
      onArremessar={noop}
      onFisgar={noop}
      onRecolher={noop}
      onAbandonar={noop}
      onIniciarDesafio={noop}
      onResgatarDesafio={noop}
      onComprarEquipamento={noop}
      onVenderCaptura={noop}
      onResgatarConquista={noop}
    />
  ),
};

export const PescariaFisga: StoryObj = {
  render: () => (
    <PescariaBolso
      loading={false}
      loadError={false}
      onRetryLoad={noop}
      state={{
        ...PESCARIA_STATE,
        situacao: "fisga",
        ultimoResultado: null,
        lance: {
          id: 9,
          modo: "normal",
          localId: "lago_tranquilo",
          fase: "fisga",
          peixe: { id: "traira_pintada", raridade: "comum", tamanhoCm: 39, forca: 2 },
          atrasoMs: 900,
          janelaMs: 570,
          duracaoMs: null,
          zonaInicio: null,
          zonaFim: null,
          zonaPerfeitaInicio: null,
          zonaPerfeitaFim: null,
        },
      }}
      soundEnabled
      onArremessar={noop}
      onFisgar={noop}
      onRecolher={noop}
      onAbandonar={noop}
      onIniciarDesafio={noop}
      onResgatarDesafio={noop}
      onComprarEquipamento={noop}
      onVenderCaptura={noop}
      onResgatarConquista={noop}
    />
  ),
};

export const PescariaRecolher: StoryObj = {
  render: () => (
    <PescariaBolso
      loading={false}
      loadError={false}
      onRetryLoad={noop}
      state={{
        ...PESCARIA_STATE,
        situacao: "recolher",
        ultimoResultado: null,
        desafio: { ...PESCARIA_STATE.desafio, ativo: true, tentativasRestantes: 2 },
        lance: {
          id: 10,
          modo: "desafio",
          localId: "lago_tranquilo",
          fase: "recolher",
          peixe: { id: "pirarucu_dourado", raridade: "lendaria", tamanhoCm: 128, forca: 4 },
          atrasoMs: null,
          janelaMs: null,
          duracaoMs: 1_700,
          zonaInicio: 320,
          zonaFim: 520,
          zonaPerfeitaInicio: 390,
          zonaPerfeitaFim: 450,
        },
      }}
      soundEnabled
      onArremessar={noop}
      onFisgar={noop}
      onRecolher={noop}
      onAbandonar={noop}
      onIniciarDesafio={noop}
      onResgatarDesafio={noop}
      onComprarEquipamento={noop}
      onVenderCaptura={noop}
      onResgatarConquista={noop}
    />
  ),
};
