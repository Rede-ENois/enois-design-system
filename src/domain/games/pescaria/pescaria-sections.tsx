import { useState } from "react";

import {
  Award,
  BookOpen,
  Check,
  Coins,
  Lock,
  ShoppingBag,
  Store,
  Target,
  Trophy,
} from "lucide-react";

import {
  PESCARIA_CATEGORIAS,
  peixeCatalogo,
  podeIniciarDesafioPescaria,
  podeResgatarConquista,
  podeResgatarDesafioPescaria,
  pontuacaoColecao,
  statusCompraEquipamento,
} from "../../../lib/games/pescaria.js";
import { cn } from "../../../lib/utils.js";
import { useMessages } from "../../../messages/messages-context.js";
import type { PescariaPainelProps } from "../../../types/domain/games/pescaria-painel-props.js";
import type { PescariaRaridade } from "../../../types/domain/games/pescaria-raridade.js";
import { Button } from "../../../ui/button.js";
import { KENNEY_PESCARIA_SPRITES } from "../../cosmetics/kenney-pescaria-sprites.js";

import { PESCARIA_PEIXE_SPRITE } from "./pescaria-sprites.js";

const RARIDADE_CLASSE: Record<PescariaRaridade, string> = {
  comum: "border-border/60 bg-muted/40 text-text-subtle",
  rara: "border-sky-500/40 bg-sky-500/10 text-sky-800 dark:text-sky-200",
  epica: "border-violet-500/40 bg-violet-500/10 text-violet-800 dark:text-violet-200",
  lendaria: "border-amber-500/50 bg-amber-500/15 text-amber-800 dark:text-amber-200",
};

function RaridadeBadge({ raridade }: { raridade: PescariaRaridade }) {
  const copy = useMessages().pescaria;
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-full border px-1.5 py-0.5 text-[10px] font-semibold",
        RARIDADE_CLASSE[raridade],
      )}
    >
      {copy.rarities[raridade]}
    </span>
  );
}

/** Saco de capturas: cada peixe pode ser vendido por Faíscas pelo orçamento oficial. */
export function PescariaSaco({
  state,
  pendingAction = null,
  onVenderCaptura,
  onSound,
}: PescariaPainelProps) {
  const copy = useMessages().pescaria;
  const busy = pendingAction !== null;

  return (
    <section
      className="surface-card p-4 sm:p-5"
      aria-labelledby="pescaria-saco-titulo"
      data-testid="pescaria-saco"
    >
      <h2 id="pescaria-saco-titulo" className="flex items-center gap-1.5 text-base font-bold">
        <ShoppingBag className="h-4 w-4 text-primary" aria-hidden="true" />
        {copy.sackTitle}
      </h2>

      <p className="mt-0.5 text-xs text-text-subtle">
        {copy.sackHint(state.saco.length, state.sacoCapacidade)}
      </p>

      {state.saco.length === 0 ? (
        <p
          className="mt-3 rounded-xl border border-dashed border-border/70 px-3 py-4 text-center text-xs text-text-subtle"
          data-testid="pescaria-saco-vazio"
        >
          {copy.sackEmpty}
        </p>
      ) : (
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {state.saco.map((captura) => {
            const chave = `vender:${captura.id}` as const;
            const pendente = pendingAction === chave;
            return (
              <li
                key={captura.id}
                data-testid={`pescaria-captura-${captura.id}`}
                className="flex items-center gap-2.5 rounded-xl border border-border/60 bg-card/60 p-2.5"
              >
                <img
                  src={KENNEY_PESCARIA_SPRITES[PESCARIA_PEIXE_SPRITE[captura.peixeId]]}
                  alt=""
                  aria-hidden="true"
                  className="h-11 w-11 shrink-0 object-contain"
                />

                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-1 text-sm font-bold text-foreground">
                    <span className="min-w-0 truncate">{copy.peixes[captura.peixeId]}</span>

                    <RaridadeBadge raridade={captura.raridade} />
                  </p>

                  <p className="mt-0.5 text-[11px] text-text-subtle">
                    {copy.sackSize(captura.tamanhoCm)} · {copy.resultQuality[captura.qualidade]}
                    {captura.desafio ? ` · ${copy.sackChallengeBadge}` : ""}
                  </p>

                  <p className="mt-0.5 text-xs font-semibold text-amber-700 dark:text-amber-300">
                    {copy.faiscas(captura.valorMf)} · {copy.conchasGain(captura.conchas)} ·{" "}
                    {copy.xpGain(captura.xp)}
                  </p>
                </div>

                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  className="shrink-0"
                  data-testid={`pescaria-vender-${captura.id}`}
                  disabled={busy}
                  onClick={() => {
                    onSound?.("sell");
                    onVenderCaptura(captura.id);
                  }}
                >
                  {pendente ? copy.sackSelling : copy.sackSell}
                </Button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

/** Livro do colecionador: as 12 espécies, quantidades, recorde de tamanho e pontos. */
export function PescariaLivro({ state }: PescariaPainelProps) {
  const copy = useMessages().pescaria;
  const pontos = pontuacaoColecao(state.livro);

  return (
    <section
      className="surface-card p-4 sm:p-5"
      aria-labelledby="pescaria-livro-titulo"
      data-testid="pescaria-livro"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 id="pescaria-livro-titulo" className="flex items-center gap-1.5 text-base font-bold">
            <BookOpen className="h-4 w-4 text-primary" aria-hidden="true" />
            {copy.bookTitle}
          </h2>

          <p className="mt-0.5 max-w-2xl text-xs text-text-subtle">{copy.bookHint}</p>
        </div>

        <span
          className="inline-flex shrink-0 items-center gap-1 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary"
          data-testid="pescaria-livro-pontos"
        >
          <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
          {copy.collectionPoints(pontos)}
        </span>
      </div>

      <p className="mt-2 text-[11px] font-semibold text-text-subtle">
        {copy.bookProgressValue(state.jogador.especiesDescobertas, state.jogador.especiesTotal)}
      </p>

      <ul className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {state.livro.map((item) => {
          const peixe = peixeCatalogo(item.peixeId);
          return (
            <li
              key={item.peixeId}
              data-testid={`pescaria-livro-${item.peixeId}`}
              data-capturado={item.capturado ? "sim" : "nao"}
              className={cn(
                "flex items-center gap-2.5 rounded-xl border p-2.5",
                item.capturado
                  ? "border-border/60 bg-card/60"
                  : "border-dashed border-border/70 bg-muted/20",
              )}
            >
              <img
                src={KENNEY_PESCARIA_SPRITES[PESCARIA_PEIXE_SPRITE[item.peixeId]]}
                alt=""
                aria-hidden="true"
                className={cn(
                  "h-11 w-11 shrink-0 object-contain",
                  !item.capturado && "pescaria-livro__sombra",
                )}
              />

              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-1 text-xs font-bold text-foreground">
                  <span className="min-w-0 truncate">
                    {item.capturado ? copy.peixes[item.peixeId] : copy.bookUnknown}
                  </span>

                  <RaridadeBadge raridade={peixe.raridade} />
                </p>

                <p className="mt-0.5 text-[11px] text-text-subtle">
                  {item.capturado
                    ? copy.bookCaught(item.quantidade, item.maiorCm)
                    : copy.bookRange(peixe.tamanhoMinCm, peixe.tamanhoMaxCm)}
                </p>

                <p className="mt-0.5 text-[11px] font-semibold text-text-subtle">
                  {copy.bookPoints(peixe.pontosBase + (item.capturado ? item.maiorCm : 0))}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Loja de conchas: equipamento de vara, linha e isca. */
export function PescariaLoja({
  state,
  pendingAction = null,
  onComprarEquipamento,
  onSound,
}: PescariaPainelProps) {
  const copy = useMessages().pescaria;
  const busy = pendingAction !== null;

  return (
    <section
      className="surface-card p-4 sm:p-5"
      aria-labelledby="pescaria-loja-titulo"
      data-testid="pescaria-loja"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 id="pescaria-loja-titulo" className="flex items-center gap-1.5 text-base font-bold">
            <Store className="h-4 w-4 text-primary" aria-hidden="true" />
            {copy.shopTitle}
          </h2>

          <p className="mt-0.5 max-w-2xl text-xs text-text-subtle">{copy.shopHint}</p>
        </div>

        <span
          className="inline-flex shrink-0 items-center gap-1 rounded-full border border-border/60 bg-card/70 px-2.5 py-1 text-xs font-semibold text-foreground"
          data-testid="pescaria-loja-conchas"
        >
          <Coins className="h-3.5 w-3.5 text-amber-600 dark:text-amber-300" aria-hidden="true" />
          {copy.conchasValue(state.jogador.conchas)}
        </span>
      </div>

      <div className="mt-3 space-y-4">
        {PESCARIA_CATEGORIAS.map((categoria) => (
          <div key={categoria} data-testid={`pescaria-loja-${categoria}`}>
            <h3 className="text-xs font-bold uppercase tracking-wider text-text-subtle">
              {copy.categories[categoria]}
            </h3>

            <ul className="mt-2 grid gap-2 sm:grid-cols-3">
              {state.equipamentos
                .filter((item) => item.categoria === categoria)
                .map((item) => {
                  const info = copy.equipments[item.id];
                  const status = statusCompraEquipamento(item, state.jogador.conchas);
                  const chave = `comprar:${item.id}` as const;
                  const pendente = pendingAction === chave;
                  const efeito =
                    item.categoria === "isca"
                      ? copy.effectIsca(item.percentual, Math.round(item.vazioPermille / 10))
                      : item.categoria === "linha"
                        ? copy.effectLinha(item.percentual)
                        : copy.effectVara(item.percentual);
                  return (
                    <li
                      key={item.id}
                      data-testid={`pescaria-item-${item.id}`}
                      className={cn(
                        "flex flex-col rounded-xl border p-3",
                        item.owned
                          ? "border-primary/40 bg-primary/5"
                          : "border-border/60 bg-card/60",
                      )}
                    >
                      <p className="flex items-start justify-between gap-1 text-sm font-bold text-foreground">
                        <span className="min-w-0">{info.name}</span>

                        <span className="shrink-0 text-[10px] font-semibold text-text-subtle">
                          {copy.shopTier(item.tier)}
                        </span>
                      </p>

                      <p className="mt-0.5 text-[11px] text-text-subtle">{info.description}</p>

                      <p className="mt-1 text-[11px] font-semibold text-primary">{efeito}</p>

                      <div className="mt-auto pt-2">
                        {item.owned ? (
                          <p className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            {copy.shopOwned}
                          </p>
                        ) : (
                          <>
                            <p className="mb-1 text-[11px] font-semibold text-text-subtle">
                              {copy.shopCost(item.custoConchas)}
                            </p>

                            <Button
                              type="button"
                              variant="secondary"
                              size="sm"
                              className="w-full"
                              data-testid={`pescaria-comprar-${item.id}`}
                              disabled={busy || status !== "ok"}
                              onClick={() => {
                                onSound?.("buy");
                                onComprarEquipamento(item.id);
                              }}
                            >
                              {pendente
                                ? copy.shopBuying
                                : status === "sem_conchas"
                                  ? copy.shopNoConchas
                                  : copy.shopBuy}
                            </Button>
                          </>
                        )}
                      </div>
                    </li>
                  );
                })}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

/** Desafio diário do lendário: treino grátis ou entrada paga em Faísca com prêmio. */
export function PescariaDesafio({
  state,
  pendingAction = null,
  onIniciarDesafio,
  onResgatarDesafio,
  onSound,
}: PescariaPainelProps) {
  const copy = useMessages().pescaria;
  const [modoPago, setModoPago] = useState(false);
  const [confirmado, setConfirmado] = useState(false);
  const desafio = state.desafio;
  const busy = pendingAction !== null;
  const iniciando = pendingAction === "desafio";
  const resgatando = pendingAction === "desafio-resgatar";
  const pago = modoPago;
  const podeIniciar = podeIniciarDesafioPescaria(state, pago, confirmado);
  const podeResgatar = podeResgatarDesafioPescaria(desafio);
  const alvo = peixeCatalogo(desafio.alvoId);
  const local = copy.locals[desafio.localId];
  const entrada = copy.faiscas(desafio.entradaMf);
  const premio = copy.faiscas(desafio.premioMf);
  const sacoCheio = state.saco.length >= state.sacoCapacidade;

  return (
    <section
      className="surface-card p-4 sm:p-5"
      aria-labelledby="pescaria-desafio-titulo"
      data-testid="pescaria-desafio"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h2
            id="pescaria-desafio-titulo"
            className="flex items-center gap-1.5 text-base font-bold"
          >
            <Target className="h-4 w-4 text-amber-600 dark:text-amber-300" aria-hidden="true" />
            {copy.challengeTitle}
          </h2>

          <p className="mt-0.5 max-w-2xl text-xs text-text-subtle">{copy.challengeHint}</p>
        </div>

        <span className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-border/60 bg-card/60 px-2.5 py-1.5">
          <img
            src={KENNEY_PESCARIA_SPRITES[PESCARIA_PEIXE_SPRITE[desafio.alvoId]]}
            alt=""
            aria-hidden="true"
            className="h-9 w-9 object-contain"
          />

          <div className="min-w-0">
            <p className="max-w-[13rem] truncate text-xs font-bold text-foreground">
              {copy.challengeTarget(copy.peixes[desafio.alvoId], local.name)}
            </p>

            <p className="text-[10px] text-text-subtle">
              {copy.rarities[alvo.raridade]} ·{" "}
              {copy.challengeProgress(desafio.tentativasRestantes, desafio.tentativasMax)}
            </p>
          </div>
        </span>
      </div>

      <div className="mt-3 rounded-xl border border-border/60 bg-card/50 p-3">
        {desafio.ativo ? (
          <div className="space-y-1" data-testid="pescaria-desafio-ativo">
            <p className="text-sm font-bold text-foreground">{copy.challengeActive}</p>

            <p className="text-xs text-text-subtle">{copy.challengeActiveHint}</p>
          </div>
        ) : podeResgatar ? (
          <div className="space-y-2" data-testid="pescaria-desafio-resgatar-bloco">
            <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">
              {copy.challengeWon(premio)}
            </p>

            <Button
              type="button"
              className="w-full sm:w-auto"
              data-testid="pescaria-desafio-resgatar"
              disabled={busy}
              onClick={() => {
                onSound?.("claim");
                onResgatarDesafio();
              }}
            >
              {resgatando ? copy.challengeClaiming : copy.challengeClaim(premio)}
            </Button>
          </div>
        ) : desafio.resgatado ? (
          <p
            className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-700 dark:text-emerald-300"
            data-testid="pescaria-desafio-resgatado"
          >
            <Check className="h-4 w-4" aria-hidden="true" />
            {copy.challengeClaimed}
          </p>
        ) : desafio.entradaPaga && !desafio.venceu ? (
          <div className="space-y-2" data-testid="pescaria-desafio-perdido">
            <p className="text-sm font-semibold text-foreground">{copy.challengeLost}</p>

            <p className="text-xs text-text-subtle">{copy.challengeRetryHint}</p>

            <Button
              type="button"
              className="w-full sm:w-auto"
              data-testid="pescaria-desafio-retry"
              disabled={busy || state.lance !== null || sacoCheio}
              onClick={() => {
                onSound?.("select");
                onIniciarDesafio(0, false);
              }}
            >
              {iniciando ? copy.challengeStarting : copy.challengeRetry}
            </Button>

            {sacoCheio ? (
              <p className="text-xs text-rose-600 dark:text-rose-300">{copy.sackFull}</p>
            ) : null}
          </div>
        ) : (
          <div className="space-y-3">
            <div
              className="grid gap-2 sm:grid-cols-2"
              role="group"
              aria-label={copy.challengeTitle}
            >
              <button
                type="button"
                data-testid="pescaria-desafio-modo-gratis"
                aria-pressed={!pago}
                disabled={busy}
                onClick={() => {
                  onSound?.("select");
                  setModoPago(false);
                }}
                className={cn(
                  "min-w-0 rounded-lg border px-3 py-2 text-left text-xs transition-colors",
                  !pago
                    ? "border-primary bg-primary/10 text-foreground"
                    : "border-border/60 bg-card/60 text-text-subtle hover:border-primary/40",
                )}
              >
                <span className="block font-bold">{copy.challengeFree}</span>

                <span className="block text-[11px] text-text-subtle">{copy.challengeFreeHint}</span>
              </button>

              <button
                type="button"
                data-testid="pescaria-desafio-modo-pago"
                aria-pressed={pago}
                disabled={busy}
                onClick={() => {
                  onSound?.("select");
                  setModoPago(true);
                }}
                className={cn(
                  "min-w-0 rounded-lg border px-3 py-2 text-left text-xs transition-colors",
                  pago
                    ? "border-primary bg-primary/10 text-foreground"
                    : "border-border/60 bg-card/60 text-text-subtle hover:border-primary/40",
                )}
              >
                <span className="block font-bold">{copy.challengePaid(entrada, premio)}</span>

                <span className="block text-[11px] text-text-subtle">{copy.challengePaidHint}</span>
              </button>
            </div>

            {pago && !desafio.entradaPaga ? (
              <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs font-medium text-foreground">
                <input
                  type="checkbox"
                  className="mt-0.5 h-4 w-4 accent-[var(--primary)]"
                  data-testid="pescaria-desafio-confirmar"
                  checked={confirmado}
                  disabled={busy}
                  onChange={(evento) => setConfirmado(evento.target.checked)}
                />

                <span className="min-w-0">{copy.challengeConfirm(entrada)}</span>
              </label>
            ) : null}

            <div className="flex flex-wrap items-center gap-3">
              <Button
                type="button"
                className="w-full sm:w-auto"
                data-testid="pescaria-desafio-iniciar"
                disabled={busy || !podeIniciar}
                onClick={() => {
                  onSound?.("select");
                  onIniciarDesafio(pago ? 1 : 0, pago && confirmado);
                }}
              >
                {iniciando
                  ? copy.challengeStarting
                  : pago
                    ? copy.challengeStartPaid(entrada)
                    : copy.challengeStartFree}
              </Button>

              {sacoCheio ? (
                <p className="text-xs text-rose-600 dark:text-rose-300">{copy.sackFull}</p>
              ) : null}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

/** Conquistas do livro com resgate de Faíscas. */
export function PescariaConquistas({
  state,
  pendingAction = null,
  onResgatarConquista,
  onSound,
}: PescariaPainelProps) {
  const copy = useMessages().pescaria;
  const busy = pendingAction !== null;

  return (
    <section
      className="surface-card p-4 sm:p-5"
      aria-labelledby="pescaria-conquistas-titulo"
      data-testid="pescaria-conquistas"
    >
      <h2 id="pescaria-conquistas-titulo" className="flex items-center gap-1.5 text-base font-bold">
        <Award className="h-4 w-4 text-primary" aria-hidden="true" />
        {copy.achievementsTitle}
      </h2>

      <p className="mt-0.5 text-xs text-text-subtle">{copy.achievementsHint}</p>

      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
        {state.conquistas.map((conquista) => {
          const info = copy.achievements[conquista.id];
          const chave = `conquista:${conquista.id}` as const;
          const pendente = pendingAction === chave;
          const pode = podeResgatarConquista(conquista);
          return (
            <li
              key={conquista.id}
              data-testid={`pescaria-conquista-${conquista.id}`}
              className={cn(
                "flex items-center gap-2.5 rounded-xl border p-3",
                conquista.resgatada
                  ? "border-emerald-500/40 bg-emerald-500/5"
                  : conquista.alcancada
                    ? "border-amber-500/40 bg-amber-500/5"
                    : "border-border/60 bg-card/60",
              )}
            >
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-foreground">{info.name}</p>

                <p className="mt-0.5 text-[11px] text-text-subtle">{info.description}</p>

                <p className="mt-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                  {copy.faiscas(conquista.recompensaMf)}
                </p>
              </div>

              {conquista.resgatada ? (
                <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  {copy.achievementClaimed}
                </span>
              ) : pode ? (
                <Button
                  type="button"
                  size="sm"
                  className="shrink-0"
                  data-testid={`pescaria-resgatar-${conquista.id}`}
                  disabled={busy}
                  onClick={() => {
                    onSound?.("claim");
                    onResgatarConquista(conquista.id);
                  }}
                >
                  {pendente
                    ? copy.achievementClaiming
                    : copy.achievementClaim(copy.faiscas(conquista.recompensaMf))}
                </Button>
              ) : (
                <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-text-subtle">
                  <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                  {copy.achievementLocked}
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Ranking público de coleção (top 20 por pontuação do livro). */
export function PescariaRanking({ ranking, rankingLoading = false }: PescariaPainelProps) {
  const copy = useMessages().pescaria;

  return (
    <section
      className="surface-card p-4 sm:p-5"
      aria-labelledby="pescaria-ranking-titulo"
      data-testid="pescaria-ranking"
    >
      <h2 id="pescaria-ranking-titulo" className="flex items-center gap-1.5 text-base font-bold">
        <Trophy className="h-4 w-4 text-primary" aria-hidden="true" />
        {copy.rankingTitle}
      </h2>

      <p className="mt-0.5 text-xs text-text-subtle">{copy.rankingHint}</p>

      {rankingLoading ? (
        <p className="mt-2 text-xs text-text-subtle" data-testid="pescaria-ranking-carregando">
          {copy.rankingLoading}
        </p>
      ) : !ranking || ranking.entries.length === 0 ? (
        <p className="mt-2 text-xs text-text-subtle" data-testid="pescaria-ranking-vazio">
          {copy.rankingEmpty}
        </p>
      ) : (
        <ol className="mt-2 space-y-1.5" data-testid="pescaria-ranking-lista">
          {ranking.entries.map((entry) => (
            <li
              key={`${entry.rank}:${entry.username}`}
              className="flex items-start justify-between gap-2 rounded-lg border border-border/50 bg-card/60 px-2.5 py-1.5 text-xs"
            >
              <span className="min-w-0">
                <span className="font-bold text-foreground">#{entry.rank}</span>{" "}
                <span className="font-semibold text-foreground">{entry.name}</span>{" "}
                <span className="text-text-subtle">@{entry.username}</span>
              </span>

              <span className="shrink-0 text-right text-[11px] font-semibold text-text-subtle">
                {copy.collectionPoints(entry.pontuacao)} ·{" "}
                {copy.bookProgressValue(entry.especies, 12)}
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
