import { useEffect, useMemo, useRef, useState } from "react";

import { Anchor, Fish, Lock, Target, Waves } from "lucide-react";

import {
  PESCARIA_CATEGORIAS,
  PESCARIA_PEIXES,
  equipamentoPorId,
  melhorEquipamento,
  peixesDoLocal,
  posicaoRecolhida,
  reacaoFisgaMs,
} from "../../../lib/games/pescaria.js";
import { cn } from "../../../lib/utils.js";
import { useMessages } from "../../../messages/messages-context.js";
import type { PescariaEquipamentoCategoria } from "../../../types/domain/games/pescaria-equipamento-categoria.js";
import type { PescariaEquipamentoId } from "../../../types/domain/games/pescaria-equipamento-id.js";
import type { PescariaEquipamento } from "../../../types/domain/games/pescaria-equipamento.js";
import type { PescariaLance } from "../../../types/domain/games/pescaria-lance.js";
import type { PescariaLocalId } from "../../../types/domain/games/pescaria-local-id.js";
import type { PescariaPainelProps } from "../../../types/domain/games/pescaria-painel-props.js";
import { Button } from "../../../ui/button.js";
import { KENNEY_PESCARIA_SPRITES } from "../../cosmetics/kenney-pescaria-sprites.js";

import { PESCARIA_PEIXE_SPRITE } from "./pescaria-sprites.js";

function agoraMs(): number {
  return typeof performance !== "undefined" && typeof performance.now === "function"
    ? performance.now()
    : Date.now();
}

const AREIA_SPRITES = [
  "terrain-sand-top-a",
  "terrain-sand-top-b",
  "terrain-sand-top-c",
  "terrain-sand-top-d",
] as const;

function CenaFundo({ localId, fase }: { localId: PescariaLocalId; fase: boolean }) {
  const peixes = peixesDoLocal(localId);
  const comum = peixes[0] ?? PESCARIA_PEIXES[0]!;
  const raro = peixes[2] ?? comum;
  return (
    <div className="pescaria-cena__fundo" aria-hidden="true">
      <span className="pescaria-cena__luz pescaria-cena__luz--a" />
      <span className="pescaria-cena__luz pescaria-cena__luz--b" />
      <img
        src={KENNEY_PESCARIA_SPRITES["background-seaweed-a"]}
        alt=""
        className="pescaria-cena__fundo-planta pescaria-cena__fundo-planta--a"
      />
      <img
        src={KENNEY_PESCARIA_SPRITES["background-seaweed-c"]}
        alt=""
        className="pescaria-cena__fundo-planta pescaria-cena__fundo-planta--b"
      />
      <img
        src={KENNEY_PESCARIA_SPRITES["background-rock-a"]}
        alt=""
        className="pescaria-cena__fundo-rocha pescaria-cena__fundo-rocha--a"
      />
      <img
        src={KENNEY_PESCARIA_SPRITES["background-rock-b"]}
        alt=""
        className="pescaria-cena__fundo-rocha pescaria-cena__fundo-rocha--b"
      />

      {!fase ? (
        <>
          <img
            src={KENNEY_PESCARIA_SPRITES[PESCARIA_PEIXE_SPRITE[comum.id]]}
            alt=""
            className="pescaria-cena__peixe pescaria-cena__peixe--a"
          />
          <img
            src={KENNEY_PESCARIA_SPRITES[PESCARIA_PEIXE_SPRITE[raro.id]]}
            alt=""
            className="pescaria-cena__peixe pescaria-cena__peixe--b"
          />
        </>
      ) : null}

      <img
        src={KENNEY_PESCARIA_SPRITES["bubble-a"]}
        alt=""
        className="pescaria-cena__bolha pescaria-cena__bolha--a"
      />
      <img
        src={KENNEY_PESCARIA_SPRITES["bubble-b"]}
        alt=""
        className="pescaria-cena__bolha pescaria-cena__bolha--b"
      />
      <img
        src={KENNEY_PESCARIA_SPRITES["bubble-c"]}
        alt=""
        className="pescaria-cena__bolha pescaria-cena__bolha--c"
      />
      <img
        src={KENNEY_PESCARIA_SPRITES["seaweed-green-a"]}
        alt=""
        className="pescaria-cena__planta pescaria-cena__planta--a"
      />
      <img
        src={KENNEY_PESCARIA_SPRITES["seaweed-pink-a"]}
        alt=""
        className="pescaria-cena__planta pescaria-cena__planta--b"
      />
      <img
        src={KENNEY_PESCARIA_SPRITES["seaweed-orange-b"]}
        alt=""
        className="pescaria-cena__planta pescaria-cena__planta--c"
      />
      <img
        src={KENNEY_PESCARIA_SPRITES["rock-a"]}
        alt=""
        className="pescaria-cena__rocha pescaria-cena__rocha--a"
      />

      <div className="pescaria-cena__areia">
        {AREIA_SPRITES.map((sprite) => (
          <img key={sprite} src={KENNEY_PESCARIA_SPRITES[sprite]} alt="" />
        ))}
      </div>
    </div>
  );
}

/** Palco da Pescaria de Bolso: escolha de local/equipamento, arremesso e as fases de fisga e recolhida. */
export function PescariaStage({
  state,
  pendingAction = null,
  onSound,
  onArremessar,
  onFisgar,
  onRecolher,
  onAbandonar,
}: PescariaPainelProps) {
  const copy = useMessages().pescaria;
  const busy = pendingAction !== null;
  const lance = state.lance;
  const chaveFase = lance ? `${lance.id}:${lance.fase}` : null;
  const desafioAtivo = state.desafio.ativo && state.lance === null && state.situacao !== "ocioso";

  const primeiroDesbloqueado =
    state.locais.find((local) => local.desbloqueado)?.id ?? state.locais[0]?.id ?? "lago_tranquilo";
  const [localSel, setLocalSel] = useState<PescariaLocalId>(primeiroDesbloqueado);
  const localSelInfo = state.locais.find((local) => local.id === localSel);
  const localEfetivo = localSelInfo?.desbloqueado ? localSel : primeiroDesbloqueado;
  const localExibido = desafioAtivo ? state.desafio.localId : localEfetivo;

  const [equipSel, setEquipSel] = useState<
    Record<PescariaEquipamentoCategoria, PescariaEquipamentoId | null>
  >({ vara: null, linha: null, isca: null });
  const selecionado = useMemo(() => {
    const escolher = (categoria: PescariaEquipamentoCategoria): PescariaEquipamento => {
      const id = equipSel[categoria];
      const escolhido = id ? equipamentoPorId(state, id) : null;
      if (escolhido?.owned) return escolhido;
      return melhorEquipamento(state, categoria);
    };
    return {
      vara: escolher("vara"),
      linha: escolher("linha"),
      isca: escolher("isca"),
    };
  }, [state, equipSel]);

  const [elapsed, setElapsed] = useState<{ chave: string; ms: number } | null>(null);
  const elapsedMs = chaveFase && elapsed?.chave === chaveFase ? elapsed.ms : 0;
  const [enviado, setEnviado] = useState<string | null>(null);
  const enviadoRef = useRef<string | null>(null);
  const autoRef = useRef<string | null>(null);
  const mordidaRef = useRef<string | null>(null);
  const busyAnteriorRef = useRef(busy);
  const [confirmarAbandono, setConfirmarAbandono] = useState(false);
  const acaoRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (!chaveFase) return;
    const inicio = agoraMs();
    setElapsed({ chave: chaveFase, ms: 0 });
    const timer = window.setInterval(() => {
      setElapsed({ chave: chaveFase, ms: Math.max(0, agoraMs() - inicio) });
    }, 16);
    return () => window.clearInterval(timer);
  }, [chaveFase]);

  const bloqueado = busy || (chaveFase !== null && enviado === chaveFase);

  useEffect(() => {
    const anterior = busyAnteriorRef.current;
    busyAnteriorRef.current = busy;
    if (anterior && !busy && chaveFase && enviadoRef.current === chaveFase) {
      enviadoRef.current = null;
      setEnviado(null);
    }
  }, [busy, chaveFase]);

  useEffect(() => {
    if (!chaveFase || !lance || bloqueado) return;
    if (lance.fase === "fisga") {
      const atraso = lance.atrasoMs ?? 0;
      const janela = lance.janelaMs ?? 0;
      if (elapsedMs >= atraso && mordidaRef.current !== chaveFase) {
        mordidaRef.current = chaveFase;
        onSound?.("bite");
      }
      if (
        elapsedMs > atraso + janela + 80 &&
        enviadoRef.current !== chaveFase &&
        autoRef.current !== chaveFase
      ) {
        autoRef.current = chaveFase;
        enviadoRef.current = chaveFase;
        setEnviado(chaveFase);
        onSound?.("miss");
        onFisgar(lance.id, janela + 1);
      }
      return;
    }
    const duracao = lance.duracaoMs ?? 0;
    if (
      elapsedMs > duracao + 40 &&
      enviadoRef.current !== chaveFase &&
      autoRef.current !== chaveFase
    ) {
      autoRef.current = chaveFase;
      enviadoRef.current = chaveFase;
      setEnviado(chaveFase);
      onRecolher(lance.id, null);
    }
  }, [chaveFase, lance, bloqueado, elapsedMs, onFisgar, onRecolher, onSound]);

  function acionarFisga(alvo: PescariaLance) {
    if (!chaveFase || bloqueado || enviadoRef.current === chaveFase) return;
    const atraso = alvo.atrasoMs ?? 0;
    const reacao = elapsedMs < atraso ? 0 : reacaoFisgaMs(elapsedMs, atraso);
    enviadoRef.current = chaveFase;
    setEnviado(chaveFase);
    onSound?.("hook");
    onFisgar(alvo.id, reacao);
  }

  function acionarRecolhida(alvo: PescariaLance) {
    if (!chaveFase || bloqueado || enviadoRef.current === chaveFase) return;
    const duracao = alvo.duracaoMs ?? 0;
    const posicao = posicaoRecolhida(elapsedMs, duracao);
    enviadoRef.current = chaveFase;
    setEnviado(chaveFase);
    onSound?.("reel");
    onRecolher(alvo.id, posicao);
  }

  function deixarPassar(alvo: PescariaLance) {
    if (!chaveFase || bloqueado || enviadoRef.current === chaveFase) return;
    enviadoRef.current = chaveFase;
    setEnviado(chaveFase);
    onRecolher(alvo.id, null);
  }

  acaoRef.current =
    chaveFase && lance && !bloqueado
      ? () => {
          if (lance.fase === "fisga") acionarFisga(lance);
          else acionarRecolhida(lance);
        }
      : null;

  useEffect(() => {
    if (!chaveFase) return;
    function aoTeclar(evento: KeyboardEvent) {
      if (evento.repeat || evento.altKey || evento.ctrlKey || evento.metaKey) return;
      if (evento.key !== " " && evento.key !== "Enter") return;
      const acionar = acaoRef.current;
      if (!acionar) return;
      const alvo = evento.target as HTMLElement | null;
      if (alvo) {
        const tag = alvo.tagName;
        if (
          tag === "INPUT" ||
          tag === "TEXTAREA" ||
          tag === "SELECT" ||
          tag === "BUTTON" ||
          tag === "A" ||
          alvo.isContentEditable
        ) {
          return;
        }
      }
      evento.preventDefault();
      acionar();
    }
    window.addEventListener("keydown", aoTeclar);
    return () => window.removeEventListener("keydown", aoTeclar);
  }, [chaveFase]);

  function arremessar() {
    if (busy || state.lance !== null) return;
    if (state.saco.length >= state.sacoCapacidade) return;
    const localId = desafioAtivo ? state.desafio.localId : localEfetivo;
    onSound?.("cast");
    onArremessar(localId, selecionado.vara.id, selecionado.linha.id, selecionado.isca.id);
  }

  function confirmarAbandonoAcao() {
    if (busy) return;
    setConfirmarAbandono(false);
    onSound?.("select");
    onAbandonar();
  }

  const efeitoEquipamento = (percentual: number, vazioPermille: number, categoria: string) => {
    if (categoria === "isca") return copy.effectIsca(percentual, Math.round(vazioPermille / 10));
    if (categoria === "linha") return copy.effectLinha(percentual);
    return copy.effectVara(percentual);
  };

  const faseFisga = lance?.fase === "fisga";
  const faseRecolher = lance?.fase === "recolher";
  const atrasoMs = lance?.atrasoMs ?? 0;
  const janelaMs = lance?.janelaMs ?? 0;
  const mordeu = faseFisga && elapsedMs >= atrasoMs;
  const progressoJanela =
    faseFisga && janelaMs > 0 && mordeu
      ? Math.max(0, Math.min(100, Math.round((1 - (elapsedMs - atrasoMs) / janelaMs) * 100)))
      : 0;
  const duracaoMs = lance?.duracaoMs ?? 1;
  const posicao = faseRecolher ? posicaoRecolhida(elapsedMs, duracaoMs) : 0;
  const zonaInicio = lance?.zonaInicio ?? 0;
  const zonaFim = lance?.zonaFim ?? 0;
  const perfeitaInicio = lance?.zonaPerfeitaInicio ?? 0;
  const perfeitaFim = lance?.zonaPerfeitaFim ?? 0;
  const mostrarAbandono = state.lance !== null || (desafioAtivo && state.desafio.ativo);

  return (
    <section
      className="surface-card overflow-hidden"
      aria-labelledby="pescaria-palco-titulo"
      data-testid="pescaria-palco"
    >
      <div className="flex flex-wrap items-start justify-between gap-2 p-4 pb-3 sm:p-5 sm:pb-3">
        <div className="min-w-0">
          <h2 id="pescaria-palco-titulo" className="flex items-center gap-1.5 text-base font-bold">
            <Anchor className="h-4 w-4 text-primary" aria-hidden="true" />
            {copy.stageTitle}
          </h2>

          <p className="mt-0.5 max-w-2xl text-xs text-text-subtle">{copy.stageHint}</p>
        </div>

        {desafioAtivo ? (
          <span
            data-testid="pescaria-desafio-badge"
            className="inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-[11px] font-semibold text-amber-800 dark:text-amber-200"
          >
            <Target className="h-3 w-3" aria-hidden="true" />
            {copy.challengeActiveBadge}
          </span>
        ) : null}
      </div>

      <div
        className={cn(
          "pescaria-cena mx-4 mb-4 sm:mx-5 sm:mb-5",
          `pescaria-cena--${localExibido}`,
          (faseFisga || faseRecolher) && "pescaria-cena--fase",
        )}
        data-local={localExibido}
        data-fase={lance?.fase ?? "ocioso"}
        data-testid="pescaria-cena"
      >
        <CenaFundo localId={localExibido} fase={faseFisga || faseRecolher} />

        {faseFisga && lance ? (
          <div className="pescaria-cena__jogo" data-testid="pescaria-fase-fisga">
            <div
              className={cn("pescaria-boia", mordeu && "pescaria-boia--mordendo")}
              aria-hidden="true"
            >
              <span className="pescaria-boia__topo" />
              <span className="pescaria-boia__onda" />
              <span className="pescaria-boia__onda pescaria-boia__onda--b" />
            </div>

            <img
              src={KENNEY_PESCARIA_SPRITES[PESCARIA_PEIXE_SPRITE[lance.peixe.id]]}
              alt=""
              aria-hidden="true"
              className={cn(
                "pescaria-cena__peixe-sombra",
                mordeu && "pescaria-cena__peixe-sombra--mordendo",
              )}
            />

            <p className="pescaria-cena__fase-titulo">
              {mordeu ? copy.fisgaBite : copy.fisgaTitle}
            </p>

            <p
              className="pescaria-cena__fase-texto"
              role="status"
              aria-live="polite"
              data-testid="pescaria-fisga-status"
            >
              {mordeu ? copy.fisgaHint : copy.fisgaWait}
            </p>

            {mordeu ? (
              <div
                className="pescaria-fisga__tempo"
                style={{ "--pescaria-progresso": `${progressoJanela}%` }}
                aria-hidden="true"
              >
                <span />
              </div>
            ) : null}

            <div className="pescaria-cena__fase-acoes">
              <Button
                type="button"
                data-testid="pescaria-fisgar"
                disabled={bloqueado}
                onClick={() => acionarFisga(lance)}
                className={cn(mordeu && "pescaria-cena__botao-mordida")}
              >
                <Fish className="h-4 w-4" aria-hidden="true" />
                {copy.fisgaAction}
              </Button>
            </div>

            <p className="pescaria-cena__fase-dica">
              {copy.fisgaWindow(janelaMs)} · {copy.fisgaPerfectHint}
            </p>
          </div>
        ) : null}

        {faseRecolher && lance ? (
          <div className="pescaria-cena__jogo" data-testid="pescaria-fase-recolher">
            <p className="pescaria-cena__fase-titulo">{copy.recolherTitle}</p>

            <p className="pescaria-cena__fase-texto" role="status" aria-live="polite">
              {copy.recolherFish(copy.peixes[lance.peixe.id], lance.peixe.tamanhoCm)}
              {" · "}
              {copy.rarities[lance.peixe.raridade]}
            </p>

            <img
              src={KENNEY_PESCARIA_SPRITES[PESCARIA_PEIXE_SPRITE[lance.peixe.id]]}
              alt=""
              aria-hidden="true"
              className="pescaria-cena__peixe-fisgado"
            />

            <div
              className="pescaria-barra"
              role="img"
              aria-label={copy.recolherHint}
              data-testid="pescaria-barra"
            >
              <span
                className="pescaria-barra__zona"
                style={{
                  "--pescaria-zona-inicio": `${zonaInicio / 10}%`,
                  "--pescaria-zona-largura": `${Math.max(0, zonaFim - zonaInicio) / 10}%`,
                }}
              />
              <span
                className="pescaria-barra__perfeita"
                style={{
                  "--pescaria-perfeita-inicio": `${perfeitaInicio / 10}%`,
                  "--pescaria-perfeita-largura": `${Math.max(0, perfeitaFim - perfeitaInicio) / 10}%`,
                }}
              />
              <span
                className="pescaria-barra__marcador"
                style={{ "--pescaria-marcador": `${posicao / 10}%` }}
              />
            </div>

            <div className="pescaria-barra__legenda" aria-hidden="true">
              <span>
                <span className="pescaria-barra__amostra pescaria-barra__amostra--boa" />
                {copy.recolherGood}
              </span>

              <span>
                <span className="pescaria-barra__amostra pescaria-barra__amostra--perfeita" />
                {copy.recolherPerfect}
              </span>
            </div>

            <div className="pescaria-cena__fase-acoes">
              <Button
                type="button"
                data-testid="pescaria-puxar"
                disabled={bloqueado}
                onClick={() => acionarRecolhida(lance)}
              >
                <Waves className="h-4 w-4" aria-hidden="true" />
                {bloqueado ? copy.recolherBusy : copy.recolherAction}
              </Button>

              <Button
                type="button"
                variant="secondary"
                data-testid="pescaria-deixar-passar"
                disabled={bloqueado}
                onClick={() => deixarPassar(lance)}
              >
                {copy.recolherPass}
              </Button>
            </div>
          </div>
        ) : null}

        {!faseFisga && !faseRecolher ? (
          <div className="pescaria-cena__ocioso">
            <span className="pescaria-cena__chip">
              <Waves className="h-3.5 w-3.5" aria-hidden="true" />
              {copy.locals[localExibido].name}
            </span>

            {desafioAtivo ? (
              <p className="pescaria-cena__aviso">{copy.challengeCastHint}</p>
            ) : (
              <p className="pescaria-cena__aviso">{copy.castHint}</p>
            )}
          </div>
        ) : null}
      </div>

      {mostrarAbandono ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/50 px-4 py-3 sm:px-5">
          {confirmarAbandono ? (
            <>
              <p className="text-xs font-medium text-foreground" role="alert">
                {copy.abandonConfirm}
              </p>

              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  data-testid="pescaria-abandonar-cancelar"
                  disabled={busy}
                  onClick={() => setConfirmarAbandono(false)}
                >
                  {copy.abandonNo}
                </Button>

                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  data-testid="pescaria-abandonar-confirmar"
                  disabled={busy}
                  onClick={confirmarAbandonoAcao}
                >
                  {busy ? copy.abandoning : copy.abandonYes}
                </Button>
              </div>
            </>
          ) : (
            <>
              <p className="text-[11px] text-text-subtle">
                {state.situacao === "desafio" ||
                (state.desafio.ativo && !faseFisga && !faseRecolher)
                  ? copy.challengeActiveHint
                  : copy.castHint}
              </p>

              <Button
                type="button"
                variant="secondary"
                size="sm"
                data-testid="pescaria-abandonar"
                disabled={busy}
                onClick={() => setConfirmarAbandono(true)}
              >
                {copy.abandonButton}
              </Button>
            </>
          )}
        </div>
      ) : null}

      {!faseFisga && !faseRecolher ? (
        <div className="space-y-4 border-t border-border/50 p-4 sm:p-5">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-text-subtle">
              {copy.chooseLocal}
            </h3>

            <ul className="mt-2 grid gap-2 sm:grid-cols-3">
              {state.locais.map((local) => {
                const ativo = !desafioAtivo && local.id === localEfetivo;
                const info = copy.locals[local.id];
                const bloqueadoLocal = !local.desbloqueado;
                return (
                  <li key={local.id} className="flex">
                    <button
                      type="button"
                      data-testid={`pescaria-local-${local.id}`}
                      aria-pressed={ativo}
                      disabled={busy || bloqueadoLocal || desafioAtivo}
                      onClick={() => {
                        onSound?.("select");
                        setLocalSel(local.id);
                      }}
                      className={cn(
                        "flex w-full flex-col rounded-xl border p-2.5 text-left transition-colors",
                        ativo
                          ? "border-primary bg-primary/10"
                          : "border-border/60 bg-card/60 hover:border-primary/40",
                        (bloqueadoLocal || desafioAtivo) && "opacity-70",
                      )}
                    >
                      <span className="flex items-center justify-between gap-1 text-sm font-bold text-foreground">
                        <span className="min-w-0 truncate">{info.name}</span>

                        {bloqueadoLocal ? (
                          <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        ) : null}
                      </span>

                      <span className="mt-0.5 text-[11px] text-text-subtle">
                        {bloqueadoLocal
                          ? copy.localLocked(local.nivelRequerido)
                          : copy.localSpecies(local.especies.length)}
                      </span>

                      <span className="mt-1 line-clamp-2 text-[11px] text-text-subtle">
                        {info.description}
                      </span>

                      <span className="mt-1.5 flex items-center gap-0.5" aria-hidden="true">
                        {local.especies.map((especie) => (
                          <img
                            key={especie}
                            src={KENNEY_PESCARIA_SPRITES[PESCARIA_PEIXE_SPRITE[especie]]}
                            alt=""
                            className={cn(
                              "h-6 w-6 object-contain",
                              bloqueadoLocal && "opacity-40 grayscale",
                            )}
                          />
                        ))}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-text-subtle">
              {copy.equipmentLabel}
            </h3>

            <div className="mt-2 grid gap-3 sm:grid-cols-3">
              {PESCARIA_CATEGORIAS.map((categoria) => {
                const opcoes = state.equipamentos.filter(
                  (item) => item.categoria === categoria && item.owned,
                );
                return (
                  <div
                    key={categoria}
                    className="min-w-0"
                    data-testid={`pescaria-equips-${categoria}`}
                  >
                    <p className="text-[11px] font-semibold text-text-subtle">
                      {copy.categories[categoria]}
                    </p>

                    <div className="mt-1 flex flex-col gap-1.5">
                      {opcoes.map((item) => {
                        const ativo = selecionado[categoria].id === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            data-testid={`pescaria-equip-${item.id}`}
                            aria-pressed={ativo}
                            disabled={busy}
                            onClick={() => {
                              onSound?.("select");
                              setEquipSel((atual) => ({ ...atual, [categoria]: item.id }));
                            }}
                            className={cn(
                              "w-full rounded-lg border px-2.5 py-1.5 text-left text-xs transition-colors",
                              ativo
                                ? "border-primary bg-primary/10 text-foreground"
                                : "border-border/60 bg-card/60 text-text-subtle hover:border-primary/40",
                            )}
                          >
                            <span className="block truncate font-semibold">
                              {copy.equipments[item.id].name}
                            </span>

                            <span className="block text-[10px] text-text-subtle">
                              {efeitoEquipamento(
                                item.percentual,
                                item.vazioPermille,
                                item.categoria,
                              )}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <p
              className="min-w-0 flex-1 text-xs text-text-subtle"
              data-testid="pescaria-arremessar-dica"
            >
              {state.saco.length >= state.sacoCapacidade
                ? copy.sackFull
                : desafioAtivo
                  ? copy.challengeCastHint
                  : copy.castHint}
            </p>

            <Button
              type="button"
              data-testid="pescaria-arremessar"
              disabled={busy || state.lance !== null || state.saco.length >= state.sacoCapacidade}
              onClick={arremessar}
            >
              <Anchor className="h-4 w-4" aria-hidden="true" />
              {pendingAction === "arremessar" ? copy.casting : copy.castButton}
            </Button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
