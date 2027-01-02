export { DailyBlocks } from "./daily/daily-blocks.js";
export { DailyGamesPanel } from "./daily/daily-games-panel.js";
export { DailyMaze } from "./daily/daily-maze.js";
export { DailyRanking } from "./daily/daily-ranking.js";
export { DailyWord } from "./daily/daily-word.js";
export { NaMosca } from "./na-mosca/na-mosca.js";
export { Eco } from "./eco/eco.js";
export { Empilha } from "./empilha/empilha.js";
export { Ritmo } from "./ritmo/ritmo.js";
export { Pares } from "./pares/pares.js";
export { Gatos } from "./gatos/gatos.js";
export { Anzol } from "./anzol/anzol.js";
export { Desvia } from "./desvia/desvia.js";
export { Labirinto } from "./labirinto/labirinto.js";
export { Circuito } from "./circuito/circuito.js";
export { Cesta } from "./cesta/cesta.js";
export { Pula } from "./pula/pula.js";
export { Balanca } from "./balanca/balanca.js";
export { Traco } from "./traco/traco.js";
export { QuebraCabeca } from "./quebra-cabeca/quebra-cabeca.js";
export { TavernaIdle } from "./taverna/taverna.js";
export { MinaIdle } from "./mina/mina.js";
export { CronicasRpg } from "./cronicas/cronicas.js";
export { FortalezaDefense } from "./fortaleza/fortaleza.js";
export { PescariaBolso } from "./pescaria/pescaria.js";
export { ExperienciasFicha } from "./experiencias-ficha/experiencias-ficha.js";
export { ExperienciasHub } from "./experiencias-hub/experiencias-hub.js";
export { ExperienciasLoja } from "./experiencias-loja/experiencias-loja.js";
export { ExperienciasPerfil } from "./experiencias-perfil/experiencias-perfil.js";
export { ExperienciasRanking } from "./experiencias-ranking/experiencias-ranking.js";
export { GameAnalyticsCard } from "./game-analytics-card.js";
export { GameBanner } from "./game-banner.js";
export { GameCommentsSection } from "./game-comments-section.js";
export { GameDetail } from "./game-detail.js";
export { GameEditorDialog } from "./game-editor-dialog.js";
export { GameIcon } from "./game-icon.js";
export { GamePlayer } from "./game-player.js";
export { GameReviewsSection } from "./game-reviews-section.js";
export { GameStatsLine } from "./game-stats-line.js";
export { GameUpdateDialog } from "./game-update-dialog.js";
export { TodayGamesCard } from "./today-games-card.js";
export {
  GRAVITY_EVERY as BLOCKS_GRAVITY_EVERY,
  MAX_ACTIONS as BLOCKS_MAX_ACTIONS,
  MAX_TICKS as BLOCKS_MAX_TICKS,
  TICK_MS as BLOCKS_TICK_MS,
  fromServerState as blocksFromServerState,
  gravity as blocksGravity,
  normalizePieces as normalizeBlocksPieces,
  stepGame as stepBlocksGame,
} from "../../lib/games/blocks-engine.js";
export { buildDailyShareText } from "../../lib/games/daily-share.js";
export {
  PARES_CARDS,
  PARES_COMBO_STEP,
  PARES_COMPLETE_BONUS,
  PARES_MAX_MISTAKES,
  PARES_MAX_SCORE,
  PARES_MISMATCH_SHOW_MS,
  PARES_PAIRS,
  PARES_PAIR_POINTS,
  buildParesDeck,
  createParesRng,
  finishPares,
  flipPares,
  idlePares,
  resultOfPares,
  startPares,
  tickPares,
} from "../../lib/games/pares.js";
export {
  ANZOL_FIRST_SPAWN_MS,
  ANZOL_GOOD_WINDOW,
  ANZOL_GOOD_WINDOW_PX,
  ANZOL_HOOK_X,
  ANZOL_PERFECT_WINDOW_PX,
  ANZOL_REFERENCE_WIDTH_PX,
  ANZOL_MAX_FRAME_MS,
  ANZOL_MAX_MISTAKES,
  ANZOL_MAX_SCORE,
  ANZOL_PERFECT_WINDOW,
  accuracyOfAnzol,
  anzolSpeedScale,
  createAnzolRng,
  finishAnzol,
  hookAnzol,
  idleAnzol,
  resultOfAnzol,
  startAnzol,
  tickAnzol,
} from "../../lib/games/anzol.js";
export {
  DESVIA_COLLISION_WIDTH,
  DESVIA_DISTANCE_POINTS_PER_SEC,
  DESVIA_FAST_METEOR_HITBOX_RADIUS_PX,
  DESVIA_FIRST_METEOR_MS,
  DESVIA_FIRST_STAR_MS,
  DESVIA_HIT_INVULNERABLE_MS,
  DESVIA_MAX_FRAME_MS,
  DESVIA_MAX_MISTAKES,
  DESVIA_MAX_SCORE,
  DESVIA_METEOR_HITBOX_RADIUS_PX,
  DESVIA_NEAR_MISS_GAP_PX,
  DESVIA_NEAR_MISS_POINTS,
  DESVIA_NEAR_MISS_WIDTH,
  DESVIA_REFERENCE_HEIGHT_PX,
  DESVIA_REFERENCE_WIDTH_PX,
  DESVIA_ROUTE_MS,
  DESVIA_SHIP_ACCEL_TAU_MS,
  DESVIA_SHIP_BRAKE_TAU_MS,
  DESVIA_SHIP_HITBOX_RADIUS_PX,
  DESVIA_SHIP_MARGIN,
  DESVIA_SHIP_SPEED,
  DESVIA_SHIP_Y,
  DESVIA_SHIP_Y_MAX,
  DESVIA_SHIP_Y_MIN,
  DESVIA_STAR_CATCH_RADIUS_PX,
  DESVIA_STAR_CATCH_WIDTH,
  DESVIA_STAR_POINTS,
  DESVIA_SUBSTEP_MS,
  createDesviaRng,
  desviaMeteorIntervalMs,
  desviaMeteorSpeed,
  desviaStarSpeed,
  finishDesvia,
  idleDesvia,
  pointDesvia,
  resultOfDesvia,
  startDesvia,
  steerDesvia,
  steerDesviaY,
  tickDesvia,
} from "../../lib/games/desvia.js";
export {
  RITMO_APPROACH_MS,
  RITMO_FIRST_NOTE_MS,
  RITMO_HIT_POINTS,
  RITMO_HIT_WINDOW_MS,
  RITMO_MAX_MISTAKES,
  RITMO_MAX_SCORE,
  RITMO_PERFECT_POINTS,
  RITMO_PERFECT_WINDOW_MS,
  RITMO_SONG_MS,
  accuracyOfRitmo,
  createRitmoRng,
  finishRitmo,
  generateRitmoChart,
  idleRitmo,
  pressRitmo,
  resultOfRitmo,
  startRitmo,
  tickRitmo,
} from "../../lib/games/ritmo.js";
export {
  EMPILHA_COLORS,
  EMPILHA_MAX_FRAME_MS,
  EMPILHA_MAX_MISTAKES,
  EMPILHA_MAX_SCORE,
  EMPILHA_MAX_SPEED,
  EMPILHA_MIN_WIDTH,
  EMPILHA_PERFECT_TOLERANCE,
  EMPILHA_SPEED_STEP,
  EMPILHA_START_SPEED,
  EMPILHA_START_WIDTH,
  accuracyOfEmpilha,
  createEmpilhaRng,
  dropEmpilha,
  empilhaSpeed,
  finishEmpilha,
  idleEmpilha,
  resultOfEmpilha,
  startEmpilha,
  tickEmpilha,
} from "../../lib/games/empilha.js";
export {
  ECO_MAX_LEVEL,
  ECO_MAX_SCORE,
  ECO_START_LENGTH,
  ECO_START_LIVES,
  accuracyOfEco,
  createEcoRng,
  ecoShowInterval,
  idleEco,
  pressEco,
  resultOfEco,
  startEco,
  tickEco,
} from "../../lib/games/eco.js";
export {
  NA_MOSCA_MAX_FRAME_MS,
  NA_MOSCA_MAX_SCORE,
  accuracyOfNaMosca,
  createNaMoscaRng,
  finishNaMosca,
  idleNaMosca,
  resultOfNaMosca,
  startNaMosca,
  swatNaMosca,
  tickNaMosca,
} from "../../lib/games/na-mosca.js";
export { MAX_GUESSES as WORD_MAX_GUESSES, WORD_LENGTH } from "../../lib/games/daily-word.js";
export {
  SLOW_LOADING_MS,
  initialPlayerState,
  playerReducer,
} from "../../lib/games/game-player-state.js";
export {
  GAME_PROTOCOL_VERSION,
  frameSandbox,
  gameOrigin,
  identityReply,
  isFromGameFrame,
  linkReply,
  parseGameMessage,
  spendReply,
} from "../../lib/games/game-protocol.js";
export type { BlocksAction } from "../../types/domain/games/blocks-action.js";
export type { BlocksLocalGame } from "../../types/domain/games/blocks-local-game.js";
export type { BlocksState } from "../../types/domain/games/blocks-state.js";
export type { DailyBlocksProps } from "../../types/domain/games/daily-blocks-props.js";
export type { DailyGamesPanelProps } from "../../types/domain/games/daily-games-panel-props.js";
export type { DailyMazeProps } from "../../types/domain/games/daily-maze-props.js";
export type { DailyRankingProps } from "../../types/domain/games/daily-ranking-props.js";
export type { DailyRankingSource } from "../../types/domain/games/daily-ranking-source.js";
export type { DailyShareResult } from "../../types/domain/games/daily-share-result.js";
export type { DailyShareStatus } from "../../types/domain/games/daily-share-status.js";
export type { DailyWordProps } from "../../types/domain/games/daily-word-props.js";
export type { GameAnalyticsCardProps } from "../../types/domain/games/game-analytics-card-props.js";
export type { GameBannerFrameProps } from "../../types/domain/games/game-banner-frame-props.js";
export type { GameBannerProps } from "../../types/domain/games/game-banner-props.js";
export type { GameCommentsSectionProps } from "../../types/domain/games/game-comments-section-props.js";
export type { GameDetailProps } from "../../types/domain/games/game-detail-props.js";
export type { GameEditorDialogProps } from "../../types/domain/games/game-editor-dialog-props.js";
export type { GameEditorValues } from "../../types/domain/games/game-editor-values.js";
export type { GameIconProps } from "../../types/domain/games/game-icon-props.js";
export type { GameImageKind } from "../../types/domain/games/game-image-kind.js";
export type { GameLinkedItem } from "../../types/domain/games/game-linked-item.js";
export type { GameLinkResult } from "../../types/domain/games/game-link-result.js";
export type { GamePlayerProps } from "../../types/domain/games/game-player-props.js";
export type { GameReviewsSectionProps } from "../../types/domain/games/game-reviews-section-props.js";
export type { GameShareRequest } from "../../types/domain/games/game-share-request.js";
export type { GameSpendRequest } from "../../types/domain/games/game-spend-request.js";
export type { GameSpendResult } from "../../types/domain/games/game-spend-result.js";
export type { GameStatsLineProps } from "../../types/domain/games/game-stats-line-props.js";
export type { GameUpdateDialogProps } from "../../types/domain/games/game-update-dialog-props.js";
export type { GameUpdateValues } from "../../types/domain/games/game-update-values.js";
export type { TodayGamesCardProps } from "../../types/domain/games/today-games-card-props.js";
export type { UserWordStats } from "../../types/domain/games/user-word-stats.js";
export type { NaMoscaFlyKind } from "../../types/domain/games/na-mosca-fly-kind.js";
export type { NaMoscaProps } from "../../types/domain/games/na-mosca-props.js";
export type { NaMoscaRewardStatus } from "../../types/domain/games/na-mosca-reward-status.js";
export type { NaMoscaRunResult } from "../../types/domain/games/na-mosca-run-result.js";
export type { EcoEvent } from "../../types/domain/games/eco-event.js";
export type { EcoLossState } from "../../types/domain/games/eco-loss-state.js";
export type { EcoPad } from "../../types/domain/games/eco-pad.js";
export type { EcoProps } from "../../types/domain/games/eco-props.js";
export type { EcoRewardStatus } from "../../types/domain/games/eco-reward-status.js";
export type { EcoRunResult } from "../../types/domain/games/eco-run-result.js";
export type { ExperienciasHubAchievement } from "../../types/domain/games/experiencias-hub-achievement.js";
export type { ExperienciasFichaCredit } from "../../types/domain/games/experiencias-ficha-credit.js";
export type { ExperienciasFichaProps } from "../../types/domain/games/experiencias-ficha-props.js";
export type { ExperienciasHubHighlight } from "../../types/domain/games/experiencias-hub-highlight.js";
export type { ExperienciasHubHistoryEntry } from "../../types/domain/games/experiencias-hub-history-entry.js";
export type { ExperienciasHubItem } from "../../types/domain/games/experiencias-hub-item.js";
export type { ExperienciasHubProps } from "../../types/domain/games/experiencias-hub-props.js";
export type { ExperienciasPerfilProps } from "../../types/domain/games/experiencias-perfil-props.js";
export type { ExperienciasRankingEntry } from "../../types/domain/games/experiencias-ranking-entry.js";
export type { ExperienciasRankingProps } from "../../types/domain/games/experiencias-ranking-props.js";
export type { EmpilhaBlock } from "../../types/domain/games/empilha-block.js";
export type { EmpilhaEvent } from "../../types/domain/games/empilha-event.js";
export type { EmpilhaLossState } from "../../types/domain/games/empilha-loss-state.js";
export type { EmpilhaProps } from "../../types/domain/games/empilha-props.js";
export type { EmpilhaRewardStatus } from "../../types/domain/games/empilha-reward-status.js";
export type { EmpilhaRunResult } from "../../types/domain/games/empilha-run-result.js";
export type { RitmoEvent } from "../../types/domain/games/ritmo-event.js";
export type { RitmoLane } from "../../types/domain/games/ritmo-lane.js";
export type { RitmoLossState } from "../../types/domain/games/ritmo-loss-state.js";
export type { RitmoNote } from "../../types/domain/games/ritmo-note.js";
export type { RitmoProps } from "../../types/domain/games/ritmo-props.js";
export type { RitmoRewardStatus } from "../../types/domain/games/ritmo-reward-status.js";
export type { RitmoRunResult } from "../../types/domain/games/ritmo-run-result.js";
export type { AnzolEntity } from "../../types/domain/games/anzol-entity.js";
export type { AnzolEvent } from "../../types/domain/games/anzol-event.js";
export type { AnzolLossState } from "../../types/domain/games/anzol-loss-state.js";
export type { AnzolProps } from "../../types/domain/games/anzol-props.js";
export type { AnzolRewardStatus } from "../../types/domain/games/anzol-reward-status.js";
export type { AnzolRunResult } from "../../types/domain/games/anzol-run-result.js";
export type { AnzolRng } from "../../types/domain/games/anzol-rng.js";
export type { AnzolSpecies } from "../../types/domain/games/anzol-species.js";
export type { AnzolState } from "../../types/domain/games/anzol-state.js";
export type { DesviaArena } from "../../types/domain/games/desvia-arena.js";
export type { DesviaEntity } from "../../types/domain/games/desvia-entity.js";
export type { DesviaEntityKind } from "../../types/domain/games/desvia-entity-kind.js";
export type { DesviaEvent } from "../../types/domain/games/desvia-event.js";
export type { DesviaFinishReason } from "../../types/domain/games/desvia-finish-reason.js";
export type { DesviaLossState } from "../../types/domain/games/desvia-loss-state.js";
export type { DesviaProps } from "../../types/domain/games/desvia-props.js";
export type { DesviaRewardStatus } from "../../types/domain/games/desvia-reward-status.js";
export type { DesviaRng } from "../../types/domain/games/desvia-rng.js";
export type { DesviaRunResult } from "../../types/domain/games/desvia-run-result.js";
export type { DesviaState } from "../../types/domain/games/desvia-state.js";
export type { LabirintoCoord } from "../../types/domain/games/labirinto-coord.js";
export type { LabirintoEvent } from "../../types/domain/games/labirinto-event.js";
export type { LabirintoFinishReason } from "../../types/domain/games/labirinto-finish-reason.js";
export type { LabirintoGrid } from "../../types/domain/games/labirinto-grid.js";
export type { LabirintoLossState } from "../../types/domain/games/labirinto-loss-state.js";
export type { LabirintoProps } from "../../types/domain/games/labirinto-props.js";
export type { LabirintoRewardStatus } from "../../types/domain/games/labirinto-reward-status.js";
export type { LabirintoRng } from "../../types/domain/games/labirinto-rng.js";
export type { LabirintoRunResult } from "../../types/domain/games/labirinto-run-result.js";
export type { LabirintoStar } from "../../types/domain/games/labirinto-star.js";
export type { LabirintoState } from "../../types/domain/games/labirinto-state.js";
export type { CircuitoEvent } from "../../types/domain/games/circuito-event.js";
export type { CircuitoFinishReason } from "../../types/domain/games/circuito-finish-reason.js";
export type { CircuitoLossState } from "../../types/domain/games/circuito-loss-state.js";
export type { CircuitoProps } from "../../types/domain/games/circuito-props.js";
export type { CircuitoRewardStatus } from "../../types/domain/games/circuito-reward-status.js";
export type { CircuitoRng } from "../../types/domain/games/circuito-rng.js";
export type { CircuitoRunResult } from "../../types/domain/games/circuito-run-result.js";
export type { CircuitoState } from "../../types/domain/games/circuito-state.js";
export type { CircuitoTile } from "../../types/domain/games/circuito-tile.js";
export type { CestaEvent } from "../../types/domain/games/cesta-event.js";
export type { CestaFinishReason } from "../../types/domain/games/cesta-finish-reason.js";
export type { CestaLossState } from "../../types/domain/games/cesta-loss-state.js";
export type { CestaProps } from "../../types/domain/games/cesta-props.js";
export type { CestaRewardStatus } from "../../types/domain/games/cesta-reward-status.js";
export type { CestaRng } from "../../types/domain/games/cesta-rng.js";
export type { CestaRunResult } from "../../types/domain/games/cesta-run-result.js";
export type { CestaState } from "../../types/domain/games/cesta-state.js";
export type { PulaEntity } from "../../types/domain/games/pula-entity.js";
export type { PulaEvent } from "../../types/domain/games/pula-event.js";
export type { PulaFinishReason } from "../../types/domain/games/pula-finish-reason.js";
export type { PulaLossState } from "../../types/domain/games/pula-loss-state.js";
export type { PulaProps } from "../../types/domain/games/pula-props.js";
export type { PulaRewardStatus } from "../../types/domain/games/pula-reward-status.js";
export type { PulaRng } from "../../types/domain/games/pula-rng.js";
export type { PulaRunResult } from "../../types/domain/games/pula-run-result.js";
export type { PulaState } from "../../types/domain/games/pula-state.js";
export type { BalancaEvent } from "../../types/domain/games/balanca-event.js";
export type { BalancaFinishReason } from "../../types/domain/games/balanca-finish-reason.js";
export type { BalancaLossState } from "../../types/domain/games/balanca-loss-state.js";
export type { BalancaProps } from "../../types/domain/games/balanca-props.js";
export type { BalancaRewardStatus } from "../../types/domain/games/balanca-reward-status.js";
export type { BalancaRng } from "../../types/domain/games/balanca-rng.js";
export type { BalancaRunResult } from "../../types/domain/games/balanca-run-result.js";
export type { BalancaState } from "../../types/domain/games/balanca-state.js";
export type { BalancaWeight } from "../../types/domain/games/balanca-weight.js";
export type { TracoEvent } from "../../types/domain/games/traco-event.js";
export type { TracoFinishReason } from "../../types/domain/games/traco-finish-reason.js";
export type { TracoLossState } from "../../types/domain/games/traco-loss-state.js";
export type { TracoObstacle } from "../../types/domain/games/traco-obstacle.js";
export type { TracoPoint } from "../../types/domain/games/traco-point.js";
export type { TracoProps } from "../../types/domain/games/traco-props.js";
export type { TracoRewardStatus } from "../../types/domain/games/traco-reward-status.js";
export type { TracoRng } from "../../types/domain/games/traco-rng.js";
export type { TracoRunResult } from "../../types/domain/games/traco-run-result.js";
export type { TracoState } from "../../types/domain/games/traco-state.js";
export type { QuebraCabecaBoard } from "../../types/domain/games/quebra-cabeca-board.js";
export type { QuebraCabecaDirection } from "../../types/domain/games/quebra-cabeca-direction.js";
export type { QuebraCabecaEvent } from "../../types/domain/games/quebra-cabeca-event.js";
export type { QuebraCabecaFinishReason } from "../../types/domain/games/quebra-cabeca-finish-reason.js";
export type { QuebraCabecaLossState } from "../../types/domain/games/quebra-cabeca-loss-state.js";
export type { QuebraCabecaProps } from "../../types/domain/games/quebra-cabeca-props.js";
export type { QuebraCabecaRewardStatus } from "../../types/domain/games/quebra-cabeca-reward-status.js";
export type { QuebraCabecaRng } from "../../types/domain/games/quebra-cabeca-rng.js";
export type { QuebraCabecaRunResult } from "../../types/domain/games/quebra-cabeca-run-result.js";
export type { QuebraCabecaSize } from "../../types/domain/games/quebra-cabeca-size.js";
export type { QuebraCabecaState } from "../../types/domain/games/quebra-cabeca-state.js";
export {
  QUEBRA_CABECA_DURATION_MS,
  QUEBRA_CABECA_LARGE_MOVE_LIMIT,
  QUEBRA_CABECA_LARGE_SIZE,
  QUEBRA_CABECA_MAX_MISTAKES,
  QUEBRA_CABECA_MAX_SCORE,
  QUEBRA_CABECA_POINTS_LARGE,
  QUEBRA_CABECA_POINTS_SMALL,
  QUEBRA_CABECA_SMALL_MOVE_LIMIT,
  QUEBRA_CABECA_SMALL_SIZE,
  createQuebraCabecaRng,
  finishQuebraCabeca,
  generateQuebraCabecaBoard,
  idleQuebraCabeca,
  isQuebraCabecaSolved,
  quebraCabecaBoardSize,
  resultOfQuebraCabeca,
  slideQuebraCabeca,
  slideQuebraCabecaDirection,
  startQuebraCabeca,
  tickQuebraCabeca,
} from "../../lib/games/quebra-cabeca.js";
export {
  TRACO_BALL_RADIUS,
  TRACO_CUP_RADIUS,
  TRACO_DURATION_MS,
  TRACO_GRAVITY,
  TRACO_MAX_MISTAKES,
  TRACO_MAX_SCORE,
  TRACO_MAX_SPEED,
  TRACO_REST_MS,
  TRACO_REST_SPEED,
  TRACO_ROOM_POINTS,
  TRACO_STROKE_HALF_WIDTH,
  TRACO_STROKE_MAX_POINTS,
  TRACO_STROKE_MIN_STEP,
  TRACO_WALL_RESTITUTION,
  beginTracoStroke,
  clearTracoStroke,
  createTracoRng,
  extendTracoStroke,
  finishTraco,
  generateTracoRoom,
  idleTraco,
  launchTraco,
  resultOfTraco,
  startTraco,
  tickTraco,
} from "../../lib/games/traco.js";
export {
  BALANCA_DISTANCE_POINTS_PER_SEC,
  BALANCA_DURATION_MS,
  BALANCA_FALL_MS,
  BALANCA_FIRST_SPAWN_MS,
  BALANCA_FULCRUM_LIMIT,
  BALANCA_KEY_SPEED,
  BALANCA_MAX_MISTAKES,
  BALANCA_MAX_SCORE,
  BALANCA_SETTLE_MS,
  BALANCA_SETTLE_POINTS,
  BALANCA_SPAWN_MAX_MS,
  BALANCA_SPAWN_MIN_MS,
  BALANCA_TIP_LIMIT,
  BALANCA_TIP_RESPAWN_MS,
  balanceTorque,
  createBalancaRng,
  finishBalanca,
  idleBalanca,
  nudgeFulcrum,
  resultOfBalanca,
  setFulcrum,
  startBalanca,
  tickBalanca,
} from "../../lib/games/balanca.js";
export {
  PULA_BASE_SPEED,
  PULA_BIRD_H,
  PULA_BIRD_W,
  PULA_BIRD_Y,
  PULA_COIN_POINTS,
  PULA_COIN_SIZE,
  PULA_DISTANCE_POINTS_PER_SEC,
  PULA_DURATION_MS,
  PULA_FIRST_COIN_MS,
  PULA_FIRST_OBSTACLE_MS,
  PULA_GRAVITY,
  PULA_GROUND_OBSTACLE_H,
  PULA_GROUND_OBSTACLE_W,
  PULA_GROUND_Y,
  PULA_INVULNERABLE_MS,
  PULA_JUMP_SPEED,
  PULA_MAX_MISTAKES,
  PULA_MAX_SCORE,
  PULA_MAX_SPEED,
  PULA_PLAYER_HALF_H,
  PULA_PLAYER_HALF_W,
  PULA_PLAYER_STAND_Y,
  PULA_PLAYER_X,
  PULA_SPAWN_X,
  PULA_SPEED_GAIN_PER_SEC,
  createPulaRng,
  finishPula,
  idlePula,
  jumpPula,
  pulaSpeed,
  resultOfPula,
  startPula,
  tickPula,
} from "../../lib/games/pula.js";
export {
  CESTA_BACKBOARD_BOTTOM,
  CESTA_BACKBOARD_OFFSET,
  CESTA_BACKBOARD_TOP,
  CESTA_BALL_RADIUS,
  CESTA_BALL_START_X,
  CESTA_BALL_START_Y,
  CESTA_BASKET_POINTS,
  CESTA_DEFAULT_AIM_X,
  CESTA_DEFAULT_AIM_Y,
  CESTA_DEFAULT_POWER,
  CESTA_DRAG_FULL,
  CESTA_DURATION_MS,
  CESTA_GRAVITY,
  CESTA_HOOP_AMPLITUDE,
  CESTA_HOOP_BASE_X,
  CESTA_HOOP_Y,
  CESTA_MAX_MISTAKES,
  CESTA_MAX_SCORE,
  CESTA_RIM_HALF,
  CESTA_RIM_RADIUS,
  CESTA_SHOT_SPEED_MAX,
  CESTA_SHOT_SPEED_MIN,
  CESTA_SWISH_BONUS,
  cestaHoopX,
  cestaShotSpeed,
  cestaTrajectory,
  createCestaRng,
  finishCesta,
  idleCesta,
  resultOfCesta,
  setAimCesta,
  shootCesta,
  startCesta,
  tickCesta,
} from "../../lib/games/cesta.js";
export {
  CIRCUITO_BOARD_POINTS,
  CIRCUITO_CELLS,
  CIRCUITO_DURATION_MS,
  CIRCUITO_EAST,
  CIRCUITO_LAMPS,
  CIRCUITO_MAX_MISTAKES,
  CIRCUITO_MAX_SCORE,
  CIRCUITO_NORTH,
  CIRCUITO_SIZE,
  CIRCUITO_SOUTH,
  CIRCUITO_WEST,
  circuitoMask,
  circuitoPowered,
  createCircuitoRng,
  energizeCircuito,
  finishCircuito,
  generateCircuitoBoard,
  idleCircuito,
  isCircuitoSolved,
  moveCircuitoCursor,
  resultOfCircuito,
  rotateCircuito,
  startCircuito,
  tickCircuito,
} from "../../lib/games/circuito.js";
export {
  LABIRINTO_BALL_RADIUS,
  LABIRINTO_COLS,
  LABIRINTO_DURATION_MS,
  LABIRINTO_EXIT_COL,
  LABIRINTO_EXIT_RADIUS,
  LABIRINTO_EXIT_ROW,
  LABIRINTO_GRAVITY,
  LABIRINTO_MAX_MISTAKES,
  LABIRINTO_MAX_SCORE,
  LABIRINTO_RESPAWN_MS,
  LABIRINTO_ROOM_POINTS,
  LABIRINTO_ROWS,
  LABIRINTO_STARS_PER_ROOM,
  LABIRINTO_STAR_POINTS,
  LABIRINTO_START_COL,
  LABIRINTO_START_ROW,
  createLabirintoRng,
  finishLabirinto,
  generateLabirintoRoom,
  idleLabirinto,
  resultOfLabirinto,
  startLabirinto,
  tickLabirinto,
  tiltLabirinto,
} from "../../lib/games/labirinto.js";
export {
  GATOS_BASE_INTERVAL_MS,
  GATOS_COLS,
  GATOS_COMBO_BONUS,
  GATOS_EMPTY,
  GATOS_LINE_POINTS,
  GATOS_LINES_PER_LEVEL,
  GATOS_MAX_DURATION_MS,
  GATOS_MAX_MISTAKES,
  GATOS_MAX_SCORE,
  GATOS_MIN_INTERVAL_MS,
  GATOS_PIECE_POINTS,
  GATOS_PHRASES_PER_CAT,
  GATOS_ROWS,
  GATOS_CATS,
  GATOS_SPEED_STEP_MS,
  GATOS_GOAL,
  createGatosRng,
  dropGatos,
  finishGatos,
  gatosDropInterval,
  gatosPieceCells,
  hardDropGatos,
  idleGatos,
  mirrorGatos,
  moveGatos,
  resultOfGatos,
  rotateGatos,
  startGatos,
  tickGatos,
} from "../../lib/games/gatos.js";
export {
  TAVERNA_MAX_OFFLINE_MS,
  TAVERNA_MELHORIAS,
  TAVERNA_MS_PER_HOUR,
  custoMelhoria,
  faiscasDeMf,
  percentualObjetivo,
  podeContratar,
  podeMelhorar,
  podeResgatar,
  previewTaverna,
  producaoMelhoria,
  requisitoCumprido,
} from "../../lib/games/taverna.js";
export type { ParesCard } from "../../types/domain/games/pares-card.js";
export type { ParesEvent } from "../../types/domain/games/pares-event.js";
export type { ParesLossState } from "../../types/domain/games/pares-loss-state.js";
export type { ParesProps } from "../../types/domain/games/pares-props.js";
export type { ParesRewardStatus } from "../../types/domain/games/pares-reward-status.js";
export type { ParesRunResult } from "../../types/domain/games/pares-run-result.js";
export type { GatosActive } from "../../types/domain/games/gatos-active.js";
export type { GatosBoard } from "../../types/domain/games/gatos-board.js";
export type { GatosCellOffset } from "../../types/domain/games/gatos-cell-offset.js";
export type { GatosEvent } from "../../types/domain/games/gatos-event.js";
export type { GatosFinishReason } from "../../types/domain/games/gatos-finish-reason.js";
export type { GatosLossState } from "../../types/domain/games/gatos-loss-state.js";
export type { GatosProps } from "../../types/domain/games/gatos-props.js";
export type { GatosRewardStatus } from "../../types/domain/games/gatos-reward-status.js";
export type { GatosRng } from "../../types/domain/games/gatos-rng.js";
export type { GatosRotation } from "../../types/domain/games/gatos-rotation.js";
export type { GatosRunResult } from "../../types/domain/games/gatos-run-result.js";
export type { GatosState } from "../../types/domain/games/gatos-state.js";
export type { TavernaActionKey } from "../../types/domain/games/taverna-action-key.js";
export type { TavernaFuncionario } from "../../types/domain/games/taverna-funcionario.js";
export type { TavernaFuncionarioId } from "../../types/domain/games/taverna-funcionario-id.js";
export type { TavernaMelhoria } from "../../types/domain/games/taverna-melhoria.js";
export type { TavernaMelhoriaConfig } from "../../types/domain/games/taverna-melhoria-config.js";
export type { TavernaEmployeesProps } from "../../types/domain/games/taverna-employees-props.js";
export type { TavernaImprovementsProps } from "../../types/domain/games/taverna-improvements-props.js";
export type { TavernaObjectivesProps } from "../../types/domain/games/taverna-objectives-props.js";
export type { TavernaRecipesProps } from "../../types/domain/games/taverna-recipes-props.js";
export type { TavernaSoundName } from "../../types/domain/games/taverna-sound-name.js";
export type { TavernaMelhoriaId } from "../../types/domain/games/taverna-melhoria-id.js";
export type { TavernaObjetivo } from "../../types/domain/games/taverna-objetivo.js";
export type { TavernaObjetivoId } from "../../types/domain/games/taverna-objetivo-id.js";
export type { TavernaPreview } from "../../types/domain/games/taverna-preview.js";
export type { TavernaProps } from "../../types/domain/games/taverna-props.js";
export type { TavernaReceita } from "../../types/domain/games/taverna-receita.js";
export type { TavernaReceitaId } from "../../types/domain/games/taverna-receita-id.js";
export type { TavernaState } from "../../types/domain/games/taverna-state.js";
export type { ExperienciasLojaItem } from "../../types/domain/games/experiencias-loja-item.js";
export {
  MINA_INTERVALO_CHEFE,
  MINA_MAX_CLIQUES,
  MINA_MAX_OFFLINE_MS,
  MINA_MAX_RELIQUIAS,
  MINA_MS_PER_HOUR,
  chefeMaxHpMina,
  cliquesParaQuebrarChefe,
  cristaisChefeMina,
  custoMelhoriaMina,
  custoProfundidadeMina,
  ehChefeMina,
  percentualMina,
  poderPorCliqueMina,
  previewMina,
  proximaProfundidadeMina,
  reliquiaIdMina,
  vidaChefePercentual,
} from "../../lib/games/mina.js";
export type { ExperienciasLojaProps } from "../../types/domain/games/experiencias-loja-props.js";
export type { MinaActionKey } from "../../types/domain/games/mina-action-key.js";
export type { MinaImprovementsProps } from "../../types/domain/games/mina-improvements-props.js";
export type { MinaMarco } from "../../types/domain/games/mina-marco.js";
export type { MinaMarcoId } from "../../types/domain/games/mina-marco-id.js";
export type { MinaMelhoria } from "../../types/domain/games/mina-melhoria.js";
export type { MinaMelhoriaId } from "../../types/domain/games/mina-melhoria-id.js";
export type { MinaMilestonesProps } from "../../types/domain/games/mina-milestones-props.js";
export type { MinaPreview } from "../../types/domain/games/mina-preview.js";
export type { MinaProps } from "../../types/domain/games/mina-props.js";
export type { MinaSoundName } from "../../types/domain/games/mina-sound-name.js";
export type { MinaState } from "../../types/domain/games/mina-state.js";
export {
  CRONICAS_ALVO_DIARIA,
  CRONICAS_APOSTA_MAXIMA,
  CRONICAS_APOSTA_MINIMA,
  CRONICAS_CLASSES,
  CRONICAS_COMPORTAMENTOS,
  CRONICAS_CONSUMIVEIS,
  CRONICAS_ITEM_TIPO,
  CRONICAS_MAX_NIVEL,
  CRONICAS_PASSOS_EXPEDICAO,
  apostaMaximaCronicas,
  classeCronicas,
  comportamentoCronicas,
  consumiveisCronicas,
  pagamentoApostaCronicas,
  percentualCronicas,
  podeIniciarExpedicaoCronicas,
  statusApostaCronicas,
  tipoItemCronicas,
  tomIntencaoCronicas,
  xpNecessarioCronicas,
} from "../../lib/games/cronicas.js";
export type { CronicasAcao } from "../../types/domain/games/cronicas-acao.js";
export type { CronicasActionKey } from "../../types/domain/games/cronicas-action-key.js";
export type { CronicasApostaStatus } from "../../types/domain/games/cronicas-aposta-status.js";
export type { CronicasAtributoId } from "../../types/domain/games/cronicas-atributo-id.js";
export type { CronicasAtributos } from "../../types/domain/games/cronicas-atributos.js";
export type { CronicasClasseId } from "../../types/domain/games/cronicas-classe-id.js";
export type { CronicasClasseInfo } from "../../types/domain/games/cronicas-classe-info.js";
export type { CronicasCombatProps } from "../../types/domain/games/cronicas-combat-props.js";
export type { CronicasComportamento } from "../../types/domain/games/cronicas-comportamento.js";
export type { CronicasConquista } from "../../types/domain/games/cronicas-conquista.js";
export type { CronicasConquistaId } from "../../types/domain/games/cronicas-conquista-id.js";
export type { CronicasDiaria } from "../../types/domain/games/cronicas-diaria.js";
export type { CronicasEquipamento } from "../../types/domain/games/cronicas-equipamento.js";
export type { CronicasEvento } from "../../types/domain/games/cronicas-evento.js";
export type { CronicasExpedicao } from "../../types/domain/games/cronicas-expedicao.js";
export type { CronicasHabilidade } from "../../types/domain/games/cronicas-habilidade.js";
export type { CronicasHabilidadeId } from "../../types/domain/games/cronicas-habilidade-id.js";
export type { CronicasHubProps } from "../../types/domain/games/cronicas-hub-props.js";
export type { CronicasInimigo } from "../../types/domain/games/cronicas-inimigo.js";
export type { CronicasInimigoId } from "../../types/domain/games/cronicas-inimigo-id.js";
export type { CronicasIntencao } from "../../types/domain/games/cronicas-intencao.js";
export type { CronicasIntencaoTom } from "../../types/domain/games/cronicas-intencao-tom.js";
export type { CronicasItemId } from "../../types/domain/games/cronicas-item-id.js";
export type { CronicasItemInventario } from "../../types/domain/games/cronicas-item-inventario.js";
export type { CronicasItemTipo } from "../../types/domain/games/cronicas-item-tipo.js";
export type { CronicasLojaItem } from "../../types/domain/games/cronicas-loja-item.js";
export type { CronicasMissao } from "../../types/domain/games/cronicas-missao.js";
export type { CronicasMissaoId } from "../../types/domain/games/cronicas-missao-id.js";
export type { CronicasMissaoTipo } from "../../types/domain/games/cronicas-missao-tipo.js";
export type { CronicasProps } from "../../types/domain/games/cronicas-props.js";
export type { CronicasReceita } from "../../types/domain/games/cronicas-receita.js";
export type { CronicasReceitaId } from "../../types/domain/games/cronicas-receita-id.js";
export type { CronicasSlotId } from "../../types/domain/games/cronicas-slot-id.js";
export type { CronicasSoundName } from "../../types/domain/games/cronicas-sound-name.js";
export type { CronicasState } from "../../types/domain/games/cronicas-state.js";
export type { CronicasVeneno } from "../../types/domain/games/cronicas-veneno.js";
export type { CronicasZona } from "../../types/domain/games/cronicas-zona.js";
export type { CronicasZonaId } from "../../types/domain/games/cronicas-zona-id.js";
export type { CronicasCampSceneProps } from "../../types/domain/games/cronicas-camp-scene-props.js";
export type { CronicasCombatSceneProps } from "../../types/domain/games/cronicas-combat-scene-props.js";
export type { MinaSceneProps } from "../../types/domain/games/mina-scene-props.js";
export type { TavernaSceneProps } from "../../types/domain/games/taverna-scene-props.js";
export {
  FORTALEZA_COLUNAS,
  FORTALEZA_CONQUISTAS_IDS,
  FORTALEZA_DIFICULDADES,
  FORTALEZA_LINHAS,
  FORTALEZA_MAPAS_IDS,
  FORTALEZA_MAX_TORRES,
  FORTALEZA_TICK_MS,
  FORTALEZA_TORRES,
  celulaNoCaminho,
  celulasNoAlcance,
  contarEventos,
  mapaState,
  ordemEspecializacoes,
  percentualOnda,
  percentualVida,
  podeIniciarDesafio,
  podeResgatarDesafio,
  statusConstrucao,
  torreCatalogo,
  torreNaCelula,
} from "../../lib/games/fortaleza.js";
export type { FortalezaActionKey } from "../../types/domain/games/fortaleza-action-key.js";
export type { FortalezaBattleProps } from "../../types/domain/games/fortaleza-battle-props.js";
export type { FortalezaCelula } from "../../types/domain/games/fortaleza-celula.js";
export type { FortalezaConquista } from "../../types/domain/games/fortaleza-conquista.js";
export type { FortalezaConquistaId } from "../../types/domain/games/fortaleza-conquista-id.js";
export type { FortalezaConstrucaoStatus } from "../../types/domain/games/fortaleza-construcao-status.js";
export type { FortalezaDesafio } from "../../types/domain/games/fortaleza-desafio.js";
export type { FortalezaDificuldadeId } from "../../types/domain/games/fortaleza-dificuldade-id.js";
export type { FortalezaEspecInfo } from "../../types/domain/games/fortaleza-espec-info.js";
export type { FortalezaEspecializacaoId } from "../../types/domain/games/fortaleza-especializacao-id.js";
export type { FortalezaEvento } from "../../types/domain/games/fortaleza-evento.js";
export type { FortalezaEventoTipo } from "../../types/domain/games/fortaleza-evento-tipo.js";
export type { FortalezaInimigoId } from "../../types/domain/games/fortaleza-inimigo-id.js";
export type { FortalezaLobbyProps } from "../../types/domain/games/fortaleza-lobby-props.js";
export type { FortalezaMapa } from "../../types/domain/games/fortaleza-mapa.js";
export type { FortalezaMapaId } from "../../types/domain/games/fortaleza-mapa-id.js";
export type { FortalezaModo } from "../../types/domain/games/fortaleza-modo.js";
export type { FortalezaPartida } from "../../types/domain/games/fortaleza-partida.js";
export type { FortalezaProps } from "../../types/domain/games/fortaleza-props.js";
export type { FortalezaRanking } from "../../types/domain/games/fortaleza-ranking.js";
export type { FortalezaRankingEntry } from "../../types/domain/games/fortaleza-ranking-entry.js";
export type { FortalezaRelatorio } from "../../types/domain/games/fortaleza-relatorio.js";
export type { FortalezaReportProps } from "../../types/domain/games/fortaleza-report-props.js";
export type { FortalezaSituacao } from "../../types/domain/games/fortaleza-situacao.js";
export type { FortalezaSoundName } from "../../types/domain/games/fortaleza-sound-name.js";
export type { FortalezaState } from "../../types/domain/games/fortaleza-state.js";
export type { FortalezaTipoDano } from "../../types/domain/games/fortaleza-tipo-dano.js";
export type { FortalezaTorre } from "../../types/domain/games/fortaleza-torre.js";
export type { FortalezaTorreCatalogo } from "../../types/domain/games/fortaleza-torre-catalogo.js";
export type { FortalezaTorreId } from "../../types/domain/games/fortaleza-torre-id.js";
export type { FortalezaUltimoResultado } from "../../types/domain/games/fortaleza-ultimo-resultado.js";

export {
  PESCARIA_ATRASO_MAX_MS,
  PESCARIA_ATRASO_MIN_MS,
  PESCARIA_CATEGORIAS,
  PESCARIA_CONQUISTAS_IDS,
  PESCARIA_ENTRADA_MF,
  PESCARIA_FISGA_POR_FORCA_MS,
  PESCARIA_JANELA_MIN_MS,
  PESCARIA_LOCAIS,
  PESCARIA_MAX_REACAO_MS,
  PESCARIA_MAX_XP,
  PESCARIA_NIVEL_MAX,
  PESCARIA_PEIXES,
  PESCARIA_PREMIO_MF,
  PESCARIA_RECOLHIDA_BASE_MS,
  PESCARIA_RECOLHIDA_POR_FORCA_MS,
  PESCARIA_SACO_CAPACIDADE,
  PESCARIA_TENTATIVAS_DESAFIO,
  PESCARIA_ZONA_BASE_PERCENT,
  PESCARIA_ZONA_PERFEITA_PERCENT,
  PESCARIA_ZONA_POR_FORCA_PERCENT,
  duracaoRecolhidaMs,
  equipamentoPorId,
  janelaFisgaMs,
  larguraZonaPermille,
  localCatalogo,
  melhorEquipamento,
  nivelParaXp,
  peixeCatalogo,
  peixesDoLocal,
  percentualXp,
  pontuacaoColecao,
  posicaoRecolhida,
  podeIniciarDesafioPescaria,
  podeResgatarConquista,
  podeResgatarDesafioPescaria,
  reacaoFisgaMs,
  statusCompraEquipamento,
  xpParaNivel,
  xpProximoNivel,
  zonaDaParada,
} from "../../lib/games/pescaria.js";
export type { PescariaActionKey } from "../../types/domain/games/pescaria-action-key.js";
export type { PescariaCaptura } from "../../types/domain/games/pescaria-captura.js";
export type { PescariaCompraStatus } from "../../types/domain/games/pescaria-compra-status.js";
export type { PescariaConquista } from "../../types/domain/games/pescaria-conquista.js";
export type { PescariaConquistaId } from "../../types/domain/games/pescaria-conquista-id.js";
export type { PescariaDesafio } from "../../types/domain/games/pescaria-desafio.js";
export type { PescariaDesfecho } from "../../types/domain/games/pescaria-desfecho.js";
export type { PescariaEquipamento } from "../../types/domain/games/pescaria-equipamento.js";
export type { PescariaEquipamentoCategoria } from "../../types/domain/games/pescaria-equipamento-categoria.js";
export type { PescariaEquipamentoId } from "../../types/domain/games/pescaria-equipamento-id.js";
export type { PescariaJogador } from "../../types/domain/games/pescaria-jogador.js";
export type { PescariaLance } from "../../types/domain/games/pescaria-lance.js";
export type { PescariaLanceFase } from "../../types/domain/games/pescaria-lance-fase.js";
export type { PescariaLanceModo } from "../../types/domain/games/pescaria-lance-modo.js";
export type { PescariaLancePeixe } from "../../types/domain/games/pescaria-lance-peixe.js";
export type { PescariaLivroItem } from "../../types/domain/games/pescaria-livro-item.js";
export type { PescariaLocal } from "../../types/domain/games/pescaria-local.js";
export type { PescariaLocalCatalogo } from "../../types/domain/games/pescaria-local-catalogo.js";
export type { PescariaLocalId } from "../../types/domain/games/pescaria-local-id.js";
export type { PescariaPainelProps } from "../../types/domain/games/pescaria-painel-props.js";
export type { PescariaPeixeCatalogo } from "../../types/domain/games/pescaria-peixe-catalogo.js";
export type { PescariaPeixeId } from "../../types/domain/games/pescaria-peixe-id.js";
export type { PescariaProps } from "../../types/domain/games/pescaria-props.js";
export type { PescariaQualidade } from "../../types/domain/games/pescaria-qualidade.js";
export type { PescariaRanking } from "../../types/domain/games/pescaria-ranking.js";
export type { PescariaRankingEntry } from "../../types/domain/games/pescaria-ranking-entry.js";
export type { PescariaRaridade } from "../../types/domain/games/pescaria-raridade.js";
export type { PescariaSituacao } from "../../types/domain/games/pescaria-situacao.js";
export type { PescariaSoundName } from "../../types/domain/games/pescaria-sound-name.js";
export type { PescariaState } from "../../types/domain/games/pescaria-state.js";
export type { PescariaUltimoResultado } from "../../types/domain/games/pescaria-ultimo-resultado.js";
export type { PescariaZonaParada } from "../../types/domain/games/pescaria-zona-parada.js";
