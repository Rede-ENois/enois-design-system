import { useMemo, useState } from "react";

import {
  Bomb,
  Coins,
  Crosshair,
  Flag,
  Heart,
  Play,
  Shield,
  Snowflake,
  Sparkles,
  Swords,
  Trash2,
  Trophy,
  X,
} from "lucide-react";

import {
  celulaNoCaminho,
  celulasNoAlcance,
  ordemEspecializacoes,
  percentualVida,
  statusConstrucao,
  torreCatalogo,
  torreNaCelula,
} from "../../../lib/games/fortaleza.js";
import { cn } from "../../../lib/utils.js";
import { useMessages } from "../../../messages/messages-context.js";
import type { FortalezaBattleProps } from "../../../types/domain/games/fortaleza-battle-props.js";
import type { FortalezaTorreId } from "../../../types/domain/games/fortaleza-torre-id.js";
import type { FortalezaTorre } from "../../../types/domain/games/fortaleza-torre.js";
import { Button } from "../../../ui/button.js";

const FORTALEZA_DESAFIO_ENTRADA_MF = 1000;

const TOWER_ICONS = {
  arqueira: Crosshair,
  morteiro: Bomb,
  gelo: Snowflake,
  estandarte: Flag,
} as const;

const TOWER_CELL_STYLES: Record<FortalezaTorreId, string> = {
  arqueira: "border-amber-500/60 bg-amber-500/25 text-amber-900 dark:text-amber-100",
  morteiro: "border-rose-500/60 bg-rose-500/25 text-rose-900 dark:text-rose-100",
  gelo: "border-cyan-500/60 bg-cyan-500/25 text-cyan-900 dark:text-cyan-100",
  estandarte: "border-emerald-500/60 bg-emerald-500/25 text-emerald-900 dark:text-emerald-100",
};

/** Campo de batalha: resumo da partida, tabuleiro 9×9, paleta, torre selecionada e onda. */
export function FortalezaBattle({
  mapa,
  partida,
  pendingAction,
  onBuild,
  onUpgrade,
  onSpecialize,
  onSell,
  onStartWave,
  onAbandon,
  onSound,
}: FortalezaBattleProps) {
  const copy = useMessages().fortaleza;
  const [tool, setTool] = useState<FortalezaTorreId | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [confirmAbandon, setConfirmAbandon] = useState(false);
  const busy = pendingAction !== null;
  const torreSelecionada =
    selectedId === null ? null : (partida.torres.find((torre) => torre.id === selectedId) ?? null);
  const mapaInfo = copy.mapas[mapa.id];
  const dificuldadeInfo = copy.difficulties[partida.dificuldade];
  const vidaPercent = percentualVida(partida.vida, partida.vidaMax);

  const alcanceSelecionado = useMemo(() => {
    if (!torreSelecionada) return new Set<string>();
    return new Set(
      celulasNoAlcance(torreSelecionada.x, torreSelecionada.y, torreSelecionada.alcance).map(
        (celula) => `${celula.x}:${celula.y}`,
      ),
    );
  }, [torreSelecionada]);

  function selecionarTool(tipo: FortalezaTorreId) {
    onSound("select");
    setSelectedId(null);
    setTool((atual) => (atual === tipo ? null : tipo));
  }

  function clicarCelula(x: number, y: number) {
    const existente = torreNaCelula(partida, x, y);
    if (existente) {
      onSound("select");
      setSelectedId(existente.id);
      setTool(null);
      return;
    }
    if (!tool) return;
    if (statusConstrucao(partida, mapa, tool, x, y) !== "ok") return;
    onSound("build");
    onBuild(tool, x, y);
  }

  function conteudoCelula(torre: FortalezaTorre | null, x: number, y: number): string {
    if (celulaNoCaminho(mapa, x, y)) return copy.cellPath;
    if (torre) return copy.cellTower(copy.torres[torre.tipo].name, torre.nivel);
    return copy.cellFree;
  }

  return (
    <div className="space-y-4">
      <section
        className="surface-card space-y-3 p-4 sm:p-5"
        aria-labelledby="fortaleza-partida-title"
        data-testid="fortaleza-partida"
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-primary">
              {copy.matchKicker}
            </p>

            <h2 id="fortaleza-partida-title" className="text-lg font-black tracking-tight">
              {mapaInfo.name}
            </h2>

            <p className="mt-0.5 text-xs text-text-subtle">
              {copy.matchStatus(mapaInfo.name, dificuldadeInfo.name)}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-1.5 text-[11px] font-semibold">
            <span
              data-testid="fortaleza-modo"
              className="rounded-full border border-border/60 bg-card/80 px-2.5 py-1 text-text-subtle"
            >
              {copy.modeLabels[partida.modo]}
            </span>
            {partida.entradaPaga ? (
              <span
                data-testid="fortaleza-entrada-paga"
                className="rounded-full border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-amber-800 dark:text-amber-200"
              >
                {copy.entryBadge(copy.faiscas(FORTALEZA_DESAFIO_ENTRADA_MF))}
              </span>
            ) : null}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <div
            data-testid="fortaleza-vida"
            className="rounded-xl border border-rose-500/30 bg-rose-500/5 p-2.5"
          >
            <p className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-text-subtle">
              <Heart className="h-3 w-3 text-rose-500" aria-hidden="true" />
              {copy.labelVida}
            </p>

            <p className="text-base font-black tabular-nums text-foreground">
              {copy.vidaValue(partida.vida, partida.vidaMax)}
            </p>

            <div
              role="progressbar"
              aria-label={copy.labelVida}
              aria-valuemin={0}
              aria-valuemax={partida.vidaMax}
              aria-valuenow={partida.vida}
              className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-muted"
            >
              <div
                className="h-full w-[var(--fortaleza-vida)] rounded-full bg-rose-500 motion-safe:transition-[width] motion-safe:duration-300"
                style={{ "--fortaleza-vida": `${vidaPercent}%` }}
              />
            </div>
          </div>

          <div
            data-testid="fortaleza-ouro"
            className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-2.5"
          >
            <p className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-text-subtle">
              <Coins className="h-3 w-3 text-amber-500" aria-hidden="true" />
              {copy.labelOuro}
            </p>

            <p className="text-base font-black tabular-nums text-foreground">
              {copy.ouroValue(partida.ouro)}
            </p>
          </div>

          <div
            data-testid="fortaleza-onda"
            className="rounded-xl border border-border/60 bg-muted/20 p-2.5"
          >
            <p className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-text-subtle">
              <Flag className="h-3 w-3 text-primary" aria-hidden="true" />
              {copy.labelOnda}
            </p>

            <p className="text-base font-black tabular-nums text-foreground">
              {copy.waveLabel(partida.proximaOnda, partida.ondasTotais)}
            </p>
          </div>

          <div
            data-testid="fortaleza-pontuacao"
            className="rounded-xl border border-violet-500/30 bg-violet-500/5 p-2.5"
          >
            <p className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-text-subtle">
              <Trophy className="h-3 w-3 text-violet-500" aria-hidden="true" />
              {copy.labelPontuacao}
            </p>

            <p className="text-base font-black tabular-nums text-foreground">
              {copy.scoreValue(partida.pontuacao)}
            </p>
          </div>
        </div>
      </section>

      <div className="grid gap-3 lg:grid-cols-2">
        <section
          className="surface-card space-y-3 p-4 sm:p-5"
          aria-labelledby="fortaleza-tabuleiro-title"
          data-testid="fortaleza-tabuleiro"
        >
          <div>
            <h2
              id="fortaleza-tabuleiro-title"
              className="flex items-center gap-1.5 text-base font-bold"
            >
              <Shield className="h-4 w-4 text-primary" aria-hidden="true" />
              {copy.boardTitle}
            </h2>

            <p className="mt-0.5 text-xs text-text-subtle">{copy.boardHint}</p>
          </div>

          <div
            role="group"
            aria-label={copy.boardLabel}
            data-testid="fortaleza-grade"
            className="mx-auto grid w-full max-w-[22rem] grid-cols-[repeat(var(--fortaleza-colunas),minmax(0,1fr))] gap-0.5 rounded-xl border border-border/60 bg-muted/20 p-1.5"
            style={{ "--fortaleza-colunas": mapa.colunas }}
          >
            {Array.from({ length: mapa.colunas * mapa.linhas }, (_, index) => {
              const x = index % mapa.colunas;
              const y = Math.floor(index / mapa.colunas);
              const caminho = celulaNoCaminho(mapa, x, y);
              const torre = torreNaCelula(partida, x, y);
              const selecionada = torre !== null && torre.id === selectedId;
              const noAlcance = alcanceSelecionado.has(`${x}:${y}`);
              const status =
                tool !== null && !torre && !caminho
                  ? statusConstrucao(partida, mapa, tool, x, y)
                  : null;
              const construivel = status === "ok";
              const desabilitada = busy || caminho || (!torre && (tool === null || !construivel));
              const IconeTorre = torre ? TOWER_ICONS[torre.tipo] : null;
              return (
                <button
                  key={`${x}:${y}`}
                  type="button"
                  data-testid={`fortaleza-celula-${x}-${y}`}
                  aria-label={copy.cellLabel(x, y, conteudoCelula(torre, x, y))}
                  aria-pressed={torre ? selecionada : undefined}
                  disabled={desabilitada}
                  onClick={() => clicarCelula(x, y)}
                  className={cn(
                    "relative flex aspect-square items-center justify-center rounded-[5px] border text-[9px] font-bold transition-colors",
                    caminho && "border-stone-500/50 bg-stone-500/30",
                    !caminho && !torre && "border-border/50 bg-card/80",
                    torre && TOWER_CELL_STYLES[torre.tipo],
                    noAlcance && "ring-1 ring-amber-400/70",
                    construivel &&
                      "border-emerald-500/70 bg-emerald-500/15 ring-1 ring-emerald-400/50",
                    selecionada && "ring-2 ring-primary",
                  )}
                >
                  {IconeTorre ? <IconeTorre className="h-3.5 w-3.5" aria-hidden="true" /> : null}
                  {torre ? (
                    <span className="absolute bottom-0 right-0.5 text-[8px] font-black leading-none">
                      {torre.nivel}
                    </span>
                  ) : null}
                  {caminho ? (
                    <span className="h-1.5 w-1.5 rounded-full bg-stone-600/70 dark:bg-stone-300/60" />
                  ) : null}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-text-subtle">
            <span>{mapaInfo.name}</span>

            <span>{copy.modeLabels[partida.modo]}</span>
          </div>
        </section>

        <div className="space-y-3">
          <section
            className="surface-card p-4 sm:p-5"
            aria-labelledby="fortaleza-paleta-title"
            data-testid="fortaleza-paleta"
          >
            <h2
              id="fortaleza-paleta-title"
              className="flex items-center gap-1.5 text-base font-bold"
            >
              <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
              {copy.paletteTitle}
            </h2>

            <p className="mt-0.5 text-xs text-text-subtle">{copy.paletteHint}</p>

            <div className="mt-2 grid grid-cols-2 gap-2">
              {(["arqueira", "morteiro", "gelo", "estandarte"] as const).map((tipo) => {
                const info = copy.torres[tipo];
                const ativa = tool === tipo;
                const semOuro = partida.ouro < torreCatalogo(tipo).custo;
                const Icone = TOWER_ICONS[tipo];
                return (
                  <button
                    key={tipo}
                    type="button"
                    data-testid={`fortaleza-torre-opcao-${tipo}`}
                    aria-pressed={ativa}
                    disabled={busy || semOuro}
                    onClick={() => selecionarTool(tipo)}
                    className={cn(
                      "rounded-xl border p-2 text-left transition-colors",
                      ativa
                        ? "border-primary bg-primary/10"
                        : "border-border/60 bg-muted/20 hover:border-primary/40",
                      semOuro && "opacity-60",
                    )}
                  >
                    <span className="flex items-center justify-between gap-1 text-xs font-bold text-foreground">
                      <span className="flex min-w-0 items-center gap-1">
                        <Icone className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />

                        <span className="truncate">{info.name}</span>
                      </span>

                      <span className="shrink-0 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                        {copy.towerCost(torreCatalogo(tipo).custo)}
                      </span>
                    </span>

                    <span className="mt-0.5 block text-[10px] font-semibold uppercase tracking-wide text-primary">
                      {info.role}
                    </span>

                    <span className="mt-0.5 block text-[11px] text-text-subtle">
                      {info.description}
                    </span>
                  </button>
                );
              })}
            </div>

            {tool ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="mt-2"
                data-testid="fortaleza-cancelar-selecao"
                onClick={() => {
                  onSound("click");
                  setTool(null);
                }}
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                {copy.paletteCancel}
              </Button>
            ) : null}
          </section>

          <section
            className="surface-card p-4 sm:p-5"
            aria-labelledby="fortaleza-torre-title"
            data-testid="fortaleza-torre-painel"
          >
            <h2
              id="fortaleza-torre-title"
              className="flex items-center gap-1.5 text-base font-bold"
            >
              <Swords className="h-4 w-4 text-primary" aria-hidden="true" />
              {copy.selectedTitle}
            </h2>

            {!torreSelecionada ? (
              <p className="mt-1 text-xs text-text-subtle" data-testid="fortaleza-sem-torre">
                {copy.selectedEmpty}
              </p>
            ) : (
              <div className="mt-2 space-y-2" data-testid="fortaleza-torre-detalhe">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-foreground">
                      {copy.torres[torreSelecionada.tipo].name}
                    </p>

                    <p className="text-[11px] text-text-subtle">
                      {copy.towerLevel(torreSelecionada.nivel, torreSelecionada.nivelMax)}
                    </p>
                  </div>

                  <span className="rounded-full border border-border/60 bg-muted/30 px-2 py-0.5 text-[10px] font-semibold text-text-subtle">
                    {torreSelecionada.especializacao
                      ? copy.especializacoes[torreSelecionada.especializacao].name
                      : copy.towerNoSpecialization}
                  </span>
                </div>

                <dl className="grid grid-cols-2 gap-1.5 text-[11px]">
                  {torreSelecionada.tipoDano !== "suporte" ? (
                    <>
                      <div className="rounded-lg bg-muted/30 px-2 py-1">
                        <dt className="text-text-subtle">{copy.statDano}</dt>

                        <dd className="font-bold text-foreground">
                          {copy.valueDano(torreSelecionada.dano)}
                        </dd>
                      </div>

                      <div className="rounded-lg bg-muted/30 px-2 py-1">
                        <dt className="text-text-subtle">{copy.statCadencia}</dt>

                        <dd className="font-bold text-foreground">
                          {copy.valueCadencia(torreSelecionada.cadenciaTicks)}
                        </dd>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="rounded-lg bg-muted/30 px-2 py-1">
                        <dt className="text-text-subtle">{copy.statBonusDano}</dt>

                        <dd className="font-bold text-foreground">
                          {copy.valueBonusDano(torreSelecionada.bonusDanoPercent)}
                        </dd>
                      </div>

                      <div className="rounded-lg bg-muted/30 px-2 py-1">
                        <dt className="text-text-subtle">{copy.statBonusCadencia}</dt>

                        <dd className="font-bold text-foreground">
                          {copy.valueBonusCadencia(torreSelecionada.bonusCadenciaPercent)}
                        </dd>
                      </div>
                    </>
                  )}
                  <div className="rounded-lg bg-muted/30 px-2 py-1">
                    <dt className="text-text-subtle">{copy.statAlcance}</dt>

                    <dd className="font-bold text-foreground">
                      {copy.valueAlcance(torreSelecionada.alcance)}
                    </dd>
                  </div>
                  {torreSelecionada.areaRaio > 0 ? (
                    <div className="rounded-lg bg-muted/30 px-2 py-1">
                      <dt className="text-text-subtle">{copy.statArea}</dt>

                      <dd className="font-bold text-foreground">
                        {copy.valueArea(torreSelecionada.areaRaio)}
                      </dd>
                    </div>
                  ) : null}
                  {torreSelecionada.slowPercent > 0 ? (
                    <div className="rounded-lg bg-muted/30 px-2 py-1">
                      <dt className="text-text-subtle">{copy.statSlow}</dt>

                      <dd className="font-bold text-foreground">
                        {copy.valueSlow(torreSelecionada.slowPercent)}
                      </dd>
                    </div>
                  ) : null}
                  <div className="rounded-lg bg-muted/30 px-2 py-1">
                    <dt className="text-text-subtle">{copy.statVenda}</dt>

                    <dd className="font-bold text-foreground">
                      {copy.valueVenda(torreSelecionada.vendaValor)}
                    </dd>
                  </div>
                </dl>

                <Button
                  type="button"
                  className="w-full"
                  data-testid={`fortaleza-melhorar-${torreSelecionada.id}`}
                  disabled={
                    busy ||
                    torreSelecionada.custoMelhoria === null ||
                    partida.ouro < torreSelecionada.custoMelhoria
                  }
                  onClick={() => {
                    onSound("upgrade");
                    onUpgrade(torreSelecionada.id);
                  }}
                >
                  {pendingAction === `melhorar:${torreSelecionada.id}`
                    ? copy.upgrading
                    : torreSelecionada.custoMelhoria === null
                      ? copy.upgradeMax
                      : partida.ouro >= torreSelecionada.custoMelhoria
                        ? copy.upgradeButton(torreSelecionada.custoMelhoria)
                        : copy.upgradeNoGold(torreSelecionada.custoMelhoria)}
                </Button>

                {torreSelecionada.nivel >= torreSelecionada.nivelMax &&
                !torreSelecionada.especializacao ? (
                  <div className="space-y-1.5 rounded-lg border border-primary/30 bg-primary/5 p-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-primary">
                      {copy.specializeTitle}
                    </p>
                    {ordemEspecializacoes(torreSelecionada).map((espec) => {
                      const info = copy.especializacoes[espec.id];
                      const pode = !busy && partida.ouro >= espec.custo;
                      return (
                        <div key={espec.id}>
                          <Button
                            type="button"
                            size="sm"
                            variant="secondary"
                            className="w-full"
                            data-testid={`fortaleza-especializar-${torreSelecionada.id}-${espec.id}`}
                            disabled={!pode}
                            onClick={() => {
                              onSound("upgrade");
                              onSpecialize(torreSelecionada.id, espec.id);
                            }}
                          >
                            {pendingAction === `especializar:${torreSelecionada.id}`
                              ? copy.specializing
                              : copy.specializeButton(info.name, espec.custo)}
                          </Button>

                          <p className="mt-0.5 text-[10px] text-text-subtle">{info.description}</p>
                        </div>
                      );
                    })}
                  </div>
                ) : null}

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    data-testid={`fortaleza-vender-${torreSelecionada.id}`}
                    disabled={busy}
                    onClick={() => {
                      onSound("sell");
                      onSell(torreSelecionada.id);
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    {pendingAction === `vender:${torreSelecionada.id}`
                      ? copy.selling
                      : copy.sellButton(torreSelecionada.vendaValor)}
                  </Button>

                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    data-testid="fortaleza-deselecionar"
                    onClick={() => {
                      onSound("click");
                      setSelectedId(null);
                    }}
                  >
                    {copy.deselect}
                  </Button>
                </div>
              </div>
            )}
          </section>

          <section
            className="surface-card space-y-2 p-4 sm:p-5"
            data-testid="fortaleza-onda-controle"
          >
            <p className="text-xs text-text-subtle">{copy.waveHint}</p>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                data-testid="fortaleza-iniciar-onda"
                disabled={busy}
                onClick={() => {
                  onSound("wave");
                  onStartWave();
                }}
              >
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                {pendingAction === "onda"
                  ? copy.waveStarting
                  : copy.startWaveButton(partida.proximaOnda)}
              </Button>

              {!confirmAbandon ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  data-testid="fortaleza-abandonar"
                  disabled={busy}
                  onClick={() => setConfirmAbandon(true)}
                >
                  {copy.abandonButton}
                </Button>
              ) : (
                <div className="flex w-full flex-wrap items-center gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 p-2 text-xs">
                  <span className="text-rose-800 dark:text-rose-200">{copy.abandonConfirm}</span>

                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    data-testid="fortaleza-confirmar-abandono"
                    disabled={busy}
                    onClick={() => {
                      onSound("click");
                      onAbandon();
                    }}
                  >
                    {pendingAction === "abandonar" ? copy.abandoning : copy.abandonYes}
                  </Button>

                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    data-testid="fortaleza-cancelar-abandono"
                    disabled={busy}
                    onClick={() => setConfirmAbandon(false)}
                  >
                    {copy.abandonNo}
                  </Button>
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
