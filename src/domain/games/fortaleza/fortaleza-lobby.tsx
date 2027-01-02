import { useState } from "react";

import { Award, Check, Coins, Lock, Map, Target, Trophy } from "lucide-react";

import {
  FORTALEZA_DIFICULDADES,
  celulaNoCaminho,
  podeIniciarDesafio,
  podeResgatarDesafio,
} from "../../../lib/games/fortaleza.js";
import { cn } from "../../../lib/utils.js";
import { useMessages } from "../../../messages/messages-context.js";
import type { FortalezaDificuldadeId } from "../../../types/domain/games/fortaleza-dificuldade-id.js";
import type { FortalezaLobbyProps } from "../../../types/domain/games/fortaleza-lobby-props.js";
import type { FortalezaMapaId } from "../../../types/domain/games/fortaleza-mapa-id.js";
import type { FortalezaMapa } from "../../../types/domain/games/fortaleza-mapa.js";
import { Button } from "../../../ui/button.js";

function MapaMini({ mapa }: { mapa: FortalezaMapa }) {
  return (
    <span
      aria-hidden="true"
      className="mt-2 grid w-full grid-cols-[repeat(var(--fortaleza-mini-colunas),minmax(0,1fr))] gap-px overflow-hidden rounded-lg border border-border/60 bg-border/40 p-px"
      style={{ "--fortaleza-mini-colunas": mapa.colunas }}
    >
      {Array.from({ length: mapa.colunas * mapa.linhas }, (_, index) => {
        const x = index % mapa.colunas;
        const y = Math.floor(index / mapa.colunas);
        return (
          <span
            key={`${x}:${y}`}
            className={cn(
              "aspect-square",
              celulaNoCaminho(mapa, x, y) ? "bg-amber-500/80" : "bg-card",
            )}
          />
        );
      })}
    </span>
  );
}

/** Lobby da Última Fortaleza: mapas/dificuldade, desafio diário, conquistas e ranking. */
export function FortalezaLobby({
  state,
  pendingAction,
  onStart,
  onStartChallenge,
  onClaimAchievement,
  onClaimChallenge,
  onSound,
  ranking,
  rankingLoading = false,
  onRankingSelect,
}: FortalezaLobbyProps) {
  const copy = useMessages().fortaleza;
  const busy = pendingAction !== null;
  const primeiroMapa = state.mapas[0]?.id ?? "vau_do_rio";
  const [mapaSel, setMapaSel] = useState<FortalezaMapaId>(primeiroMapa);
  const [dificuldade, setDificuldade] = useState<FortalezaDificuldadeId>("normal");
  const [modoDesafio, setModoDesafio] = useState<"gratis" | "pago">("gratis");
  const [confirmado, setConfirmado] = useState(false);

  const mapaSelecionado = state.mapas.find((mapa) => mapa.id === mapaSel) ?? state.mapas[0];
  const nomeMapaSel = mapaSelecionado
    ? copy.mapas[mapaSelecionado.id].name
    : copy.mapas[primeiroMapa].name;
  const nomeDificuldade = copy.difficulties[dificuldade].name;
  const desafio = state.desafio;
  const resultado = state.ultimoResultado;
  const pago = modoDesafio === "pago";
  const podeDesafiar = podeIniciarDesafio(desafio, pago, confirmado);
  const podeResgatar = podeResgatarDesafio(desafio);
  const rankingMapa = ranking?.mapa ?? mapaSel;
  const rankingDificuldade = ranking?.dificuldade ?? dificuldade;
  const pontos = (valor: number) => Math.max(0, Math.round(valor)).toLocaleString("pt-BR");

  function selecionarMapa(id: FortalezaMapaId) {
    onSound("select");
    setMapaSel(id);
    onRankingSelect?.(id, dificuldade);
  }

  function selecionarDificuldade(id: FortalezaDificuldadeId) {
    onSound("select");
    setDificuldade(id);
    onRankingSelect?.(mapaSel, id);
  }

  return (
    <div className="space-y-4">
      {resultado ? (
        <section
          data-testid="fortaleza-ultimo-resultado"
          className={cn(
            "rounded-2xl border p-4",
            resultado.vitoria
              ? "border-emerald-500/40 bg-emerald-500/10"
              : "border-rose-500/40 bg-rose-500/10",
          )}
        >
          <p className="text-[11px] font-bold uppercase tracking-wider text-text-subtle">
            {copy.lastResultTitle}
          </p>

          <h2 className="text-base font-black text-foreground">
            {resultado.vitoria ? copy.lastResultVictory : copy.lastResultDefeat}
          </h2>

          <p className="mt-0.5 text-xs text-text-subtle">
            {copy.matchStatus(
              copy.mapas[resultado.mapa].name,
              copy.difficulties[resultado.dificuldade].name,
            )}
          </p>

          <p className="mt-1 text-xs font-semibold text-foreground">
            {copy.lastResultSummary(
              copy.scoreValue(resultado.pontuacao),
              resultado.ondas,
              resultado.ondasTotais,
            )}
          </p>
          {resultado.recorde ? (
            <p className="mt-1.5 inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 dark:text-emerald-200">
              <Check className="h-3 w-3" aria-hidden="true" />
              {copy.lastResultRecord}
            </p>
          ) : null}
        </section>
      ) : null}

      <section
        className="surface-card p-4 sm:p-5"
        aria-labelledby="fortaleza-mapas-title"
        data-testid="fortaleza-mapas"
      >
        <h2 id="fortaleza-mapas-title" className="flex items-center gap-1.5 text-base font-bold">
          <Map className="h-4 w-4 text-primary" aria-hidden="true" />
          {copy.mapsTitle}
        </h2>

        <p className="mt-0.5 text-xs text-text-subtle">{copy.mapsHint}</p>

        <ul className="mt-3 grid gap-3 sm:grid-cols-3">
          {state.mapas.map((mapa) => {
            const info = copy.mapas[mapa.id];
            const ativo = mapa.id === mapaSel;
            return (
              <li key={mapa.id} className="flex">
                <button
                  type="button"
                  data-testid={`fortaleza-mapa-${mapa.id}`}
                  aria-pressed={ativo}
                  disabled={busy}
                  onClick={() => selecionarMapa(mapa.id)}
                  className={cn(
                    "flex w-full flex-col rounded-xl border p-3 text-left transition-colors",
                    ativo
                      ? "border-primary bg-primary/10"
                      : "border-border/60 bg-muted/20 hover:border-primary/40",
                  )}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-foreground">{info.name}</span>
                    {ativo ? (
                      <Check className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                    ) : null}
                  </span>

                  <span className="mt-0.5 text-[11px] text-text-subtle">{info.description}</span>

                  <span className="mt-1.5 text-[11px] font-semibold text-foreground">
                    {copy.mapStats(mapa.ondas, mapa.vidaBase, mapa.ouroBase)}
                  </span>

                  <MapaMini mapa={mapa} />
                </button>
              </li>
            );
          })}
        </ul>

        <p className="mt-4 text-[11px] font-semibold uppercase tracking-wider text-text-subtle">
          {copy.difficultyLabel}
        </p>

        <div className="mt-1.5 grid gap-2 sm:grid-cols-3">
          {FORTALEZA_DIFICULDADES.map((id) => {
            const info = copy.difficulties[id];
            const ativo = id === dificuldade;
            return (
              <button
                key={id}
                type="button"
                data-testid={`fortaleza-dificuldade-${id}`}
                aria-pressed={ativo}
                disabled={busy}
                onClick={() => selecionarDificuldade(id)}
                className={cn(
                  "rounded-xl border p-2.5 text-left transition-colors",
                  ativo
                    ? "border-primary bg-primary/10"
                    : "border-border/60 bg-muted/20 hover:border-primary/40",
                )}
              >
                <span className="text-xs font-bold text-foreground">{info.name}</span>

                <span className="mt-0.5 block text-[11px] text-text-subtle">
                  {info.description}
                </span>
              </button>
            );
          })}
        </div>

        <Button
          type="button"
          className="mt-3 w-full sm:w-auto"
          data-testid="fortaleza-iniciar-partida"
          disabled={busy}
          onClick={() => {
            onSound("click");
            onStart(mapaSel, dificuldade);
          }}
        >
          {pendingAction === `iniciar:${mapaSel}:${dificuldade}`
            ? copy.starting
            : copy.startButton(nomeMapaSel, nomeDificuldade)}
        </Button>
      </section>

      <section
        className="surface-card space-y-3 p-4 sm:p-5"
        aria-labelledby="fortaleza-desafio-title"
        data-testid="fortaleza-desafio"
      >
        <h2 id="fortaleza-desafio-title" className="flex items-center gap-1.5 text-base font-bold">
          <Target className="h-4 w-4 text-primary" aria-hidden="true" />
          {copy.challengeTitle}
        </h2>

        <p className="text-xs text-text-subtle">{copy.challengeHint}</p>

        <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5 text-xs font-medium text-amber-800 dark:text-amber-200">
          {copy.challengeOdds(copy.faiscas(desafio.entradaMf), copy.faiscas(desafio.premioMf))}
        </p>

        <div className="grid gap-2 sm:grid-cols-2">
          <button
            type="button"
            data-testid="fortaleza-desafio-modo-gratis"
            aria-pressed={!pago}
            disabled={busy}
            onClick={() => {
              onSound("select");
              setModoDesafio("gratis");
            }}
            className={cn(
              "rounded-xl border p-2.5 text-left transition-colors",
              !pago
                ? "border-primary bg-primary/10"
                : "border-border/60 bg-muted/20 hover:border-primary/40",
            )}
          >
            <span className="block text-xs font-bold text-foreground">{copy.challengeFree}</span>

            <span className="mt-0.5 block text-[11px] text-text-subtle">
              {copy.challengeFreeHint}
            </span>
          </button>

          <button
            type="button"
            data-testid="fortaleza-desafio-modo-pago"
            aria-pressed={pago}
            disabled={busy}
            onClick={() => {
              onSound("select");
              setModoDesafio("pago");
            }}
            className={cn(
              "rounded-xl border p-2.5 text-left transition-colors",
              pago
                ? "border-primary bg-primary/10"
                : "border-border/60 bg-muted/20 hover:border-primary/40",
            )}
          >
            <span className="block text-xs font-bold text-foreground">
              {copy.challengePaid(copy.faiscas(desafio.entradaMf), copy.faiscas(desafio.premioMf))}
            </span>

            <span className="mt-0.5 block text-[11px] text-text-subtle">
              {copy.challengePaidHint}
            </span>
          </button>
        </div>

        {desafio.entradaPaga ? (
          <p
            data-testid="fortaleza-desafio-entrada-paga"
            className="text-xs font-medium text-emerald-700 dark:text-emerald-300"
          >
            {copy.challengeEntryPaid}
          </p>
        ) : null}

        {pago && !desafio.entradaPaga ? (
          <label className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-2 text-[11px] text-amber-800 dark:text-amber-200">
            <input
              type="checkbox"
              data-testid="fortaleza-desafio-confirmar"
              checked={confirmado}
              disabled={busy}
              onChange={(event) => setConfirmado(event.target.checked)}
              className="mt-0.5 accent-amber-600"
            />

            <span>{copy.challengeConfirm(copy.faiscas(desafio.entradaMf))}</span>
          </label>
        ) : null}

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            data-testid="fortaleza-desafio-iniciar"
            disabled={busy || !podeDesafiar}
            onClick={() => {
              onSound("click");
              onStartChallenge(pago ? 1 : 0);
            }}
          >
            {pendingAction === "desafio"
              ? copy.challengeStarting
              : pago
                ? copy.challengeStartPaid(copy.faiscas(desafio.entradaMf))
                : copy.challengeStartFree}
          </Button>

          {podeResgatar ? (
            <Button
              type="button"
              variant="secondary"
              data-testid="fortaleza-desafio-resgatar"
              disabled={busy}
              onClick={() => {
                onSound("claim");
                onClaimChallenge();
              }}
            >
              <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
              {pendingAction === "desafio-resgatar"
                ? copy.claiming
                : copy.challengeClaim(copy.faiscas(desafio.premioMf))}
            </Button>
          ) : null}
        </div>

        {desafio.resgatado ? (
          <p
            data-testid="fortaleza-desafio-resgatado"
            className="flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300"
          >
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
            {copy.challengeClaimed}
          </p>
        ) : !podeResgatar && desafio.entradaPaga ? (
          <p className="text-xs text-text-subtle" data-testid="fortaleza-desafio-pendente">
            {copy.challengePendingVictory}
          </p>
        ) : !podeResgatar && !desafio.entradaPaga ? (
          <p className="flex items-center gap-1 text-xs text-text-subtle">
            <Lock className="h-3 w-3 shrink-0" aria-hidden="true" />
            {copy.challengeLocked}
          </p>
        ) : null}
      </section>

      <section
        className="surface-card p-4 sm:p-5"
        aria-labelledby="fortaleza-conquistas-title"
        data-testid="fortaleza-conquistas"
      >
        <h2
          id="fortaleza-conquistas-title"
          className="flex items-center gap-1.5 text-base font-bold"
        >
          <Award className="h-4 w-4 text-amber-500" aria-hidden="true" />
          {copy.conquestsTitle}
        </h2>

        <p className="mt-0.5 text-xs text-text-subtle">{copy.conquestsHint}</p>

        <ul className="mt-3 space-y-2">
          {state.conquistas.map((conquista) => {
            const info = copy.conquistas[conquista.id];
            const pending = pendingAction === `conquista:${conquista.id}`;
            const pode = conquista.alcancada && !conquista.resgatada && !busy;
            return (
              <li
                key={conquista.id}
                data-testid={`fortaleza-conquista-${conquista.id}`}
                className={cn(
                  "flex flex-wrap items-center gap-3 rounded-xl border p-3",
                  conquista.resgatada
                    ? "border-emerald-500/40 bg-emerald-500/10"
                    : "border-border/60 bg-muted/20",
                )}
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-foreground">{info.name}</p>

                  <p className="mt-0.5 text-xs text-text-subtle">{info.description}</p>

                  <p className="mt-1 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                    {copy.faiscas(conquista.recompensaMf)}
                  </p>
                </div>

                <Button
                  type="button"
                  size="sm"
                  className="shrink-0"
                  data-testid={`fortaleza-resgatar-${conquista.id}`}
                  disabled={!pode}
                  onClick={() => {
                    onSound("claim");
                    onClaimAchievement(conquista.id);
                  }}
                >
                  {conquista.resgatada
                    ? copy.claimed
                    : conquista.alcancada
                      ? pending
                        ? copy.claiming
                        : copy.claimReward(copy.faiscas(conquista.recompensaMf))
                      : copy.rewardLocked}
                </Button>
              </li>
            );
          })}
        </ul>
      </section>

      {ranking !== undefined ? (
        <section
          className="surface-card p-4 sm:p-5"
          aria-labelledby="fortaleza-ranking-title"
          data-testid="fortaleza-ranking"
        >
          <h2
            id="fortaleza-ranking-title"
            className="flex items-center gap-1.5 text-base font-bold"
          >
            <Coins className="h-4 w-4 text-amber-500" aria-hidden="true" />
            {copy.rankingTitle}
          </h2>

          <p className="mt-0.5 text-xs text-text-subtle">
            {copy.rankingSubtitle(
              copy.mapas[rankingMapa].name,
              copy.difficulties[rankingDificuldade].name,
            )}
          </p>

          {rankingLoading ? (
            <p className="mt-2 text-xs text-text-subtle" data-testid="fortaleza-ranking-carregando">
              {copy.rankingLoading}
            </p>
          ) : !ranking || ranking.entries.length === 0 ? (
            <p className="mt-2 text-xs text-text-subtle" data-testid="fortaleza-ranking-vazio">
              {copy.rankingEmpty}
            </p>
          ) : (
            <ol className="mt-2 space-y-1.5" data-testid="fortaleza-ranking-lista">
              {ranking.entries.slice(0, 5).map((entry) => (
                <li
                  key={`${entry.rank}-${entry.username}`}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted/20 px-2.5 py-1.5 text-xs"
                >
                  <span className="text-foreground">
                    {copy.rankingEntry(
                      entry.rank,
                      entry.name.trim() ? entry.name : entry.username,
                      pontos(entry.pontuacao),
                      entry.ondas,
                    )}
                  </span>
                  {entry.vitoria ? (
                    <span className="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                      {copy.rankingVictory}
                    </span>
                  ) : null}
                </li>
              ))}
            </ol>
          )}
        </section>
      ) : null}
    </div>
  );
}
