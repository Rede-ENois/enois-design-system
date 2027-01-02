import { useState } from "react";

import {
  Backpack,
  Check,
  Coins,
  Hammer,
  Heart,
  Lock,
  Map,
  ScrollText,
  Target,
  Trophy,
} from "lucide-react";

import { infoItem, nomeInimigo, nomeItem } from "../../../lib/games/cronicas-eventos.js";
import {
  CRONICAS_APOSTA_MAXIMA,
  CRONICAS_APOSTA_MINIMA,
  apostaMaximaCronicas,
  pagamentoApostaCronicas,
  percentualCronicas,
  podeIniciarExpedicaoCronicas,
  statusApostaCronicas,
  tipoItemCronicas,
} from "../../../lib/games/cronicas.js";
import { cn } from "../../../lib/utils.js";
import { useMessages } from "../../../messages/messages-context.js";
import type { CronicasHubProps } from "../../../types/domain/games/cronicas-hub-props.js";
import type { CronicasItemTipo } from "../../../types/domain/games/cronicas-item-tipo.js";
import type { CronicasSlotId } from "../../../types/domain/games/cronicas-slot-id.js";
import { Button } from "../../../ui/button.js";

import { CronicasCampScene } from "./cronicas-scene.js";

const TIPOS_ITEM: readonly CronicasItemTipo[] = [
  "arma",
  "armadura",
  "acessorio",
  "consumivel",
  "material",
];

const SLOTS: readonly CronicasSlotId[] = ["arma", "armadura", "acessorio"];

/** Acampamento das Crônicas: zonas/apostas, diária, missões, conquistas, mochila, forja e loja. */
export function CronicasHub({
  state,
  pendingAction,
  onStartExpedition,
  onRest,
  onEquip,
  onUnequip,
  onBuy,
  onCraft,
  onClaimMission,
  onClaimAchievement,
  onClaimDaily,
  onSound,
}: CronicasHubProps) {
  const copy = useMessages().cronicas;
  const busy = pendingAction !== null;
  const [apostas, setApostas] = useState<Record<string, number>>({});
  const [confirmacoes, setConfirmacoes] = useState<Record<string, boolean>>({});

  function atualizarAposta(zonaId: string, valor: number) {
    const limpo = Number.isFinite(valor) ? Math.max(0, Math.floor(valor)) : 0;
    setApostas((atual) => ({ ...atual, [zonaId]: limpo }));
    if (limpo === 0) {
      setConfirmacoes((atual) => ({ ...atual, [zonaId]: false }));
    }
  }

  function atualizarConfirmacao(zonaId: string, valor: boolean) {
    setConfirmacoes((atual) => ({ ...atual, [zonaId]: valor }));
  }

  const grupos = TIPOS_ITEM.map((tipo) => ({
    tipo,
    itens: state.inventario.filter((item) => tipoItemCronicas(item.id) === tipo),
  })).filter((grupo) => grupo.itens.length > 0);

  return (
    <div className="space-y-4">
      <CronicasCampScene classe={state.classe} nivel={state.nivel} />

      <div className="grid gap-3 sm:grid-cols-2">
        <section
          className="surface-card flex flex-col justify-between gap-3 p-4"
          aria-labelledby="cronicas-diaria-title"
          data-testid="cronicas-diaria"
        >
          <div>
            <h2
              id="cronicas-diaria-title"
              className="flex items-center gap-1.5 text-base font-bold"
            >
              <Target className="h-4 w-4 text-primary" aria-hidden="true" />
              {copy.dailyTitle}
            </h2>

            <p className="mt-0.5 text-xs text-text-subtle">{copy.dailyHint}</p>
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 text-xs font-semibold">
              <span>{copy.dailyProgress(state.diaria.abates, state.diaria.alvo)}</span>

              <span className="text-amber-700 dark:text-amber-300">
                {copy.faiscas(state.diaria.recompensaMf)}
              </span>
            </div>

            <div
              role="progressbar"
              aria-label={copy.dailyProgressLabel}
              aria-valuemin={0}
              aria-valuemax={state.diaria.alvo}
              aria-valuenow={Math.min(state.diaria.abates, state.diaria.alvo)}
              className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-muted"
            >
              <div
                className="h-full w-[var(--cronicas-daily)] rounded-full bg-primary motion-safe:transition-[width] motion-safe:duration-500"
                style={{
                  "--cronicas-daily": `${percentualCronicas(state.diaria.abates, state.diaria.alvo)}%`,
                }}
              />
            </div>
          </div>

          {state.diaria.resgatada ? (
            <p className="flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              {copy.dailyClaimed}
            </p>
          ) : state.diaria.concluida ? (
            <Button
              type="button"
              size="sm"
              data-testid="cronicas-diaria-resgatar"
              disabled={busy}
              onClick={() => {
                onSound("coin");
                onClaimDaily();
              }}
            >
              {pendingAction === "diaria"
                ? copy.claiming
                : copy.dailyClaim(copy.faiscas(state.diaria.recompensaMf))}
            </Button>
          ) : (
            <p className="text-xs text-text-subtle">{copy.dailyIncomplete}</p>
          )}
        </section>

        <section className="surface-card flex flex-col justify-between gap-3 p-4">
          <div className="flex items-start gap-2">
            <Heart className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" aria-hidden="true" />

            <p className="text-sm text-text-subtle">{copy.restHint}</p>
          </div>

          <Button
            type="button"
            variant="secondary"
            size="sm"
            data-testid="cronicas-descansar"
            disabled={busy}
            onClick={() => {
              onSound("heal");
              onRest();
            }}
          >
            {pendingAction === "descansar" ? copy.resting : copy.restButton}
          </Button>
        </section>
      </div>

      <section className="surface-card p-4 sm:p-5" aria-labelledby="cronicas-zonas-title">
        <h2 id="cronicas-zonas-title" className="flex items-center gap-1.5 text-base font-bold">
          <Map className="h-4 w-4 text-primary" aria-hidden="true" />
          {copy.zonesTitle}
        </h2>

        <p className="mt-0.5 text-xs text-text-subtle">{copy.zonesHint}</p>

        <ul className="mt-3 grid gap-3 sm:grid-cols-2">
          {state.zonas.map((zona) => {
            const info = copy.zones[zona.id];
            const aposta = apostas[zona.id] ?? 0;
            const confirmado = confirmacoes[zona.id] ?? false;
            const status = statusApostaCronicas(state.ouro, aposta, confirmado);
            const valido = podeIniciarExpedicaoCronicas(state, zona.id, aposta, confirmado);
            const pending = pendingAction === `expedicao:${zona.id}`;
            const maximo = apostaMaximaCronicas(state.ouro);
            return (
              <li
                key={zona.id}
                data-testid={`cronicas-zona-${zona.id}`}
                className={cn(
                  "flex flex-col rounded-xl border p-3",
                  zona.desbloqueada
                    ? "border-border/60 bg-muted/20"
                    : "border-border/50 bg-muted/10 opacity-80",
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-bold text-foreground">{info.name}</span>
                  {zona.chefeDerrotado ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                      <Check className="h-3 w-3" aria-hidden="true" />
                      {copy.zoneCleared}
                    </span>
                  ) : null}
                </div>

                <p className="mt-1 text-xs text-text-subtle">{info.description}</p>

                <p className="mt-1 text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                  {copy.zoneBoss(nomeInimigo(copy, zona.chefeId))}
                </p>

                {zona.desbloqueada ? (
                  <>
                    <label
                      htmlFor={`cronicas-aposta-${zona.id}`}
                      className="mt-2 text-[11px] font-semibold text-text-subtle"
                    >
                      {copy.zoneWagerLabel}
                    </label>

                    <input
                      id={`cronicas-aposta-${zona.id}`}
                      data-testid={`cronicas-aposta-${zona.id}`}
                      type="number"
                      min={0}
                      max={CRONICAS_APOSTA_MAXIMA}
                      step={10}
                      inputMode="numeric"
                      value={aposta > 0 ? String(aposta) : ""}
                      disabled={busy}
                      onChange={(event) => atualizarAposta(zona.id, Number(event.target.value))}
                      className="mt-1 h-9 w-full rounded-lg border border-border/60 bg-card px-2.5 text-sm tabular-nums text-foreground outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                    />

                    <p className="mt-1 text-[11px] text-text-subtle">
                      {copy.zoneWagerHint(CRONICAS_APOSTA_MINIMA, CRONICAS_APOSTA_MAXIMA)}
                    </p>

                    {aposta > 0 ? (
                      <div className="mt-2 space-y-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 p-2 text-[11px] text-amber-800 dark:text-amber-200">
                        <label className="flex items-start gap-1.5">
                          <input
                            type="checkbox"
                            data-testid={`cronicas-confirmar-risco-${zona.id}`}
                            checked={confirmado}
                            disabled={busy}
                            onChange={(event) =>
                              atualizarConfirmacao(zona.id, event.target.checked)
                            }
                            className="mt-0.5 accent-amber-600"
                          />

                          <span>{copy.zoneWagerConfirm(aposta)}</span>
                        </label>

                        <p className="font-semibold">
                          {copy.zoneWagerPayout(pagamentoApostaCronicas(aposta))}
                        </p>
                      </div>
                    ) : null}

                    {status !== "sem_aposta" && status !== "ok" ? (
                      <p
                        data-testid={`cronicas-aposta-erro-${zona.id}`}
                        className="mt-1 text-[11px] font-semibold text-rose-700 dark:text-rose-300"
                      >
                        {copy.zoneWagerInvalid[status]}
                      </p>
                    ) : null}

                    <Button
                      type="button"
                      size="sm"
                      className="mt-2"
                      data-testid={`cronicas-iniciar-expedicao-${zona.id}`}
                      disabled={!valido || busy}
                      onClick={() => {
                        onSound("click");
                        onStartExpedition(zona.id, Math.min(aposta, maximo));
                      }}
                    >
                      {pending ? copy.zoneStarting : copy.zoneStart}
                    </Button>
                  </>
                ) : (
                  <p className="mt-2 flex items-center gap-1 text-[11px] text-text-subtle">
                    <Lock className="h-3 w-3 shrink-0" aria-hidden="true" />
                    {copy.zoneLocked(nomeInimigo(copy, zona.requisitoChefeId))}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <div className="grid gap-3 lg:grid-cols-2">
        <section className="surface-card p-4 sm:p-5" aria-labelledby="cronicas-missoes-title">
          <h2 id="cronicas-missoes-title" className="flex items-center gap-1.5 text-base font-bold">
            <ScrollText className="h-4 w-4 text-primary" aria-hidden="true" />
            {copy.questsTitle}
          </h2>

          <p className="mt-0.5 text-xs text-text-subtle">{copy.questsHint}</p>

          <ul className="mt-3 space-y-2">
            {state.missoes.map((missao) => {
              const info = copy.missions[missao.id];
              const itemNome = missao.recompensaItemId
                ? nomeItem(copy, missao.recompensaItemId)
                : null;
              const itemTexto =
                itemNome && missao.recompensaItemQtd > 1
                  ? `${itemNome} ×${missao.recompensaItemQtd}`
                  : itemNome;
              const pending = pendingAction === `missao:${missao.id}`;
              const podeResgatar = missao.concluida && !missao.resgatada && !busy;
              return (
                <li
                  key={missao.id}
                  data-testid={`cronicas-missao-${missao.id}`}
                  className={cn(
                    "rounded-xl border p-3",
                    missao.resgatada
                      ? "border-emerald-500/40 bg-emerald-500/10"
                      : "border-border/60 bg-muted/20",
                  )}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-card px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-text-subtle">
                      {copy.questTypes[missao.tipo]}
                    </span>

                    <span className="text-sm font-bold text-foreground">{info.name}</span>
                  </div>

                  <p className="mt-1 text-xs text-text-subtle">{info.description}</p>

                  <div className="mt-2 flex items-center gap-2">
                    <div
                      role="progressbar"
                      aria-label={copy.questProgressLabel(info.name)}
                      aria-valuemin={0}
                      aria-valuemax={missao.alvo}
                      aria-valuenow={Math.min(missao.progresso, missao.alvo)}
                      className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted"
                    >
                      <div
                        className="h-full w-[var(--cronicas-quest)] rounded-full bg-primary motion-safe:transition-[width] motion-safe:duration-500"
                        style={{
                          "--cronicas-quest": `${percentualCronicas(missao.progresso, missao.alvo)}%`,
                        }}
                      />
                    </div>

                    <span className="text-[11px] font-semibold tabular-nums text-text-subtle">
                      {copy.questProgress(missao.progresso, missao.alvo)}
                    </span>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-amber-700 dark:text-amber-300">
                      {copy.questReward(missao.recompensaOuro, itemTexto)}
                    </span>

                    <Button
                      type="button"
                      size="sm"
                      data-testid={`cronicas-resgatar-missao-${missao.id}`}
                      disabled={!podeResgatar}
                      onClick={() => {
                        onSound("coin");
                        onClaimMission(missao.id);
                      }}
                    >
                      {missao.resgatada
                        ? copy.questClaimed
                        : missao.concluida
                          ? pending
                            ? copy.questClaiming
                            : copy.questClaim
                          : copy.questLocked}
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="surface-card p-4 sm:p-5" aria-labelledby="cronicas-conquistas-title">
          <h2
            id="cronicas-conquistas-title"
            className="flex items-center gap-1.5 text-base font-bold"
          >
            <Trophy className="h-4 w-4 text-amber-500" aria-hidden="true" />
            {copy.achievementsTitle}
          </h2>

          <p className="mt-0.5 text-xs text-text-subtle">{copy.achievementsHint}</p>

          <ul className="mt-3 space-y-2">
            {state.conquistas.map((conquista) => {
              const info = copy.achievements[conquista.id];
              const pending = pendingAction === `conquista:${conquista.id}`;
              const podeResgatar = conquista.alcancada && !conquista.resgatada && !busy;
              return (
                <li
                  key={conquista.id}
                  data-testid={`cronicas-conquista-${conquista.id}`}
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
                    data-testid={`cronicas-resgatar-conquista-${conquista.id}`}
                    disabled={!podeResgatar}
                    onClick={() => {
                      onSound("coin");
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
      </div>

      <section className="surface-card p-4 sm:p-5" aria-labelledby="cronicas-equip-title">
        <h2 id="cronicas-equip-title" className="flex items-center gap-1.5 text-base font-bold">
          <Backpack className="h-4 w-4 text-primary" aria-hidden="true" />
          {copy.equipmentTitle}
        </h2>

        <p className="mt-0.5 text-xs text-text-subtle">{copy.equipmentHint}</p>

        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          {SLOTS.map((slot) => {
            const itemId = state.equipamento[slot];
            const info = infoItem(copy, itemId);
            const pending = pendingAction === `desequipar:${slot}`;
            return (
              <div
                key={slot}
                data-testid={`cronicas-slot-${slot}`}
                className="rounded-xl border border-border/60 bg-muted/20 p-3"
              >
                <p className="text-[10px] font-semibold uppercase tracking-wider text-text-subtle">
                  {copy.slots[slot]}
                </p>

                <p className="mt-0.5 text-sm font-bold text-foreground">
                  {itemId ? info.name : copy.emptySlot}
                </p>
                {itemId ? (
                  <>
                    <p className="mt-0.5 text-[11px] text-text-subtle">{info.description}</p>

                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      className="mt-2"
                      data-testid={`cronicas-desequipar-${slot}`}
                      disabled={busy}
                      onClick={() => {
                        onSound("click");
                        onUnequip(slot);
                      }}
                    >
                      {pending ? copy.unequipping : copy.unequipButton}
                    </Button>
                  </>
                ) : null}
              </div>
            );
          })}
        </div>

        <h3 className="mt-4 text-sm font-bold">{copy.inventoryTitle}</h3>
        {state.inventario.length === 0 ? (
          <p className="mt-1 text-xs text-text-subtle" data-testid="cronicas-inventario-vazio">
            {copy.inventoryEmpty}
          </p>
        ) : (
          <div className="mt-2 space-y-3">
            {grupos.map((grupo) => (
              <div key={grupo.tipo}>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-text-subtle">
                  {copy.itemTypes[grupo.tipo]}
                </p>

                <ul className="mt-1 grid gap-2 sm:grid-cols-2">
                  {grupo.itens.map((item) => {
                    const info = infoItem(copy, item.id);
                    const equipavel =
                      grupo.tipo === "arma" ||
                      grupo.tipo === "armadura" ||
                      grupo.tipo === "acessorio";
                    const pending = pendingAction === `equipar:${item.id}`;
                    return (
                      <li
                        key={item.id}
                        data-testid={`cronicas-item-${item.id}`}
                        className="flex items-start justify-between gap-2 rounded-xl border border-border/60 bg-muted/10 p-2.5"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-foreground">
                            {info.name}{" "}
                            <span className="font-semibold text-text-subtle">
                              {copy.inventoryQty(item.qtd)}
                            </span>
                          </p>

                          <p className="mt-0.5 text-[11px] text-text-subtle">{info.description}</p>
                        </div>
                        {equipavel ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="secondary"
                            className="shrink-0"
                            data-testid={`cronicas-equipar-${item.id}`}
                            disabled={busy}
                            onClick={() => {
                              onSound("click");
                              onEquip(item.id);
                            }}
                          >
                            {pending ? copy.equipping : copy.equipButton}
                          </Button>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="grid gap-3 lg:grid-cols-2">
        <section className="surface-card p-4 sm:p-5" aria-labelledby="cronicas-forja-title">
          <h2 id="cronicas-forja-title" className="flex items-center gap-1.5 text-base font-bold">
            <Hammer className="h-4 w-4 text-primary" aria-hidden="true" />
            {copy.craftingTitle}
          </h2>

          <p className="mt-0.5 text-xs text-text-subtle">{copy.craftingHint}</p>

          <ul className="mt-3 space-y-2">
            {state.receitas.map((receita) => {
              const info = infoItem(copy, receita.itemId);
              const pending = pendingAction === `forjar:${receita.id}`;
              return (
                <li
                  key={receita.id}
                  data-testid={`cronicas-receita-${receita.id}`}
                  className="rounded-xl border border-border/60 bg-muted/20 p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-bold text-foreground">{info.name}</span>

                    <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                      {copy.craftGold(receita.ouro)}
                    </span>
                  </div>

                  <p className="mt-0.5 text-[11px] text-text-subtle">{info.description}</p>

                  <p className="mt-1.5 text-[10px] font-semibold uppercase tracking-wider text-text-subtle">
                    {copy.materialsTitle}
                  </p>

                  <ul className="mt-1 flex flex-wrap gap-1.5">
                    {receita.materiais.map((material) => {
                      const tem =
                        state.inventario.find((item) => item.id === material.id)?.qtd ?? 0;
                      const suficiente = tem >= material.qtd;
                      return (
                        <li
                          key={material.id}
                          className={cn(
                            "rounded-full border px-2 py-0.5 text-[10px] font-semibold",
                            suficiente
                              ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                              : "border-border/60 bg-card text-text-subtle",
                          )}
                        >
                          {copy.materialLine(nomeItem(copy, material.id), material.qtd)}
                        </li>
                      );
                    })}
                  </ul>

                  <Button
                    type="button"
                    size="sm"
                    className="mt-2"
                    data-testid={`cronicas-forjar-${receita.id}`}
                    disabled={!receita.disponivel || busy}
                    onClick={() => {
                      onSound("click");
                      onCraft(receita.id);
                    }}
                  >
                    {pending
                      ? copy.crafting
                      : receita.disponivel
                        ? copy.craftButton
                        : copy.craftUnavailable}
                  </Button>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="surface-card p-4 sm:p-5" aria-labelledby="cronicas-loja-title">
          <h2 id="cronicas-loja-title" className="flex items-center gap-1.5 text-base font-bold">
            <Coins className="h-4 w-4 text-amber-500" aria-hidden="true" />
            {copy.shopTitle}
          </h2>

          <p className="mt-0.5 text-xs text-text-subtle">{copy.shopHint}</p>

          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {state.loja.map((produto) => {
              const info = infoItem(copy, produto.id);
              const qtd = state.inventario.find((item) => item.id === produto.id)?.qtd ?? 0;
              const pending = pendingAction === `comprar:${produto.id}`;
              const pode = state.ouro >= produto.precoOuro && !busy;
              return (
                <li
                  key={produto.id}
                  data-testid={`cronicas-loja-${produto.id}`}
                  className="flex flex-col rounded-xl border border-border/60 bg-muted/20 p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-foreground">{info.name}</span>
                    {qtd > 0 ? (
                      <span className="rounded-full bg-card px-2 py-0.5 text-[10px] font-semibold text-text-subtle">
                        {copy.shopOwned(qtd)}
                      </span>
                    ) : null}
                  </div>

                  <p className="mt-0.5 text-[11px] text-text-subtle">{info.description}</p>

                  <p className="mt-1 text-xs font-semibold text-amber-700 dark:text-amber-300">
                    {copy.priceGold(produto.precoOuro)}
                  </p>

                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    className="mt-2"
                    data-testid={`cronicas-comprar-${produto.id}`}
                    disabled={!pode}
                    onClick={() => {
                      onSound("coin");
                      onBuy(produto.id);
                    }}
                  >
                    {pending
                      ? copy.buying
                      : state.ouro >= produto.precoOuro
                        ? copy.buyButton(produto.precoOuro)
                        : copy.shopNoGold}
                  </Button>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </div>
  );
}
