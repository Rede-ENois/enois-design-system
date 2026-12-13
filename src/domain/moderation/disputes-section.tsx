import { useState } from "react";

import { ShieldAlert } from "lucide-react";

import { useMessages } from "../../messages/messages-context.js";
import { ListRowSkeletons } from "../../patterns/skeletons/list-row-skeletons.js";
import type { DisputeData } from "../../types/domain/moderation/dispute-data.js";
import type { DisputeDecision } from "../../types/domain/moderation/dispute-decision.js";
import type { DisputeInvestigation } from "../../types/domain/moderation/dispute-investigation.js";
import type { DisputeParty } from "../../types/domain/moderation/dispute-party.js";
import type { DisputesSectionProps } from "../../types/domain/moderation/disputes-section-props.js";
import { Badge } from "../../ui/badge.js";
import { Button } from "../../ui/button.js";
import { ConfirmDialog } from "../../ui/confirm-dialog.js";
import { Textarea } from "../../ui/textarea.js";

/** A nota mínima da decisão (o backend também exige; aqui para não deixar o clique passar vazio). */
const NOTE_MIN = 10;
const NOTE_MAX = 500;

/**
 * Contestações de transferência. O card abre a investigação (só leitura: os dois lados, a
 * transferência no ledger, a denúncia, divergências objetivas), pede a nota OBRIGATÓRIA e só
 * então confirma — deferir devolve o dinheiro e restringe quem recebeu; rejeitar restringe quem
 * contestou. "Deixar em investigação" não decide nada. A decisão é sempre de uma pessoa.
 */
export function DisputesSection({
  loading,
  disputes,
  pending,
  onOpen,
  onUphold,
  onReject,
  onInvestigate,
}: DisputesSectionProps) {
  const messages = useMessages().disputesSection;
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <section className="space-y-3" aria-label={messages.title}>
      <div className="flex items-center gap-2">
        <ShieldAlert className="h-4 w-4 text-primary" />

        <h2 className="text-sm font-semibold uppercase tracking-widest text-text-subtle">
          {messages.title}
        </h2>
      </div>

      {loading ? (
        <ListRowSkeletons />
      ) : disputes.length === 0 ? (
        <p className="rounded-2xl border border-border-soft bg-surface-card p-4 text-sm text-text-subtle">
          {messages.empty}
        </p>
      ) : (
        <ul className="space-y-3">
          {disputes.map((disputa) => (
            <DisputeCard
              key={disputa.id}
              dispute={disputa}
              pending={Boolean(pending)}
              open={openId === disputa.id}
              onToggle={() => {
                const next = openId === disputa.id ? null : disputa.id;
                setOpenId(next);
                if (next) onOpen?.(next);
              }}
              onUphold={onUphold}
              onReject={onReject}
              onInvestigate={onInvestigate}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

function DisputeCard({
  dispute,
  pending,
  open,
  onToggle,
  onUphold,
  onReject,
  onInvestigate,
}: {
  dispute: DisputeData;
  pending: boolean;
  open: boolean;
  onToggle: () => void;
  onUphold: (disputeId: string, note: string) => void;
  onReject: (disputeId: string, note: string) => void;
  onInvestigate?: (disputeId: string) => void;
}) {
  const messages = useMessages().disputesSection;
  const [note, setNote] = useState("");
  const [confirming, setConfirming] = useState<DisputeDecision | null>(null);
  const detail = dispute.investigation;
  const deciding = note.trim().length < NOTE_MIN;
  const busy = pending || Boolean(detail?.reversal.frozen);

  const confirm = () => {
    const decision = confirming;
    setConfirming(null);
    if (decision === "uphold") onUphold(dispute.id, note.trim());
    if (decision === "reject") onReject(dispute.id, note.trim());
  };

  return (
    <li className="space-y-2 rounded-2xl border border-border-soft bg-surface-card p-4">
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-sm font-semibold">
          {messages.transfer(dispute.amountLabel, dispute.reason)}
        </p>

        <Badge variant="outline">{dispute.stateLabel || messages.state("OPEN")}</Badge>
      </div>

      <p className="text-xs text-text-subtle">
        {messages.reference(dispute.createdAtLabel, dispute.entryRef.slice(0, 16))}
      </p>

      {dispute.investigatingByLabel && (
        <p className="text-xs text-text-subtle">
          {messages.investigatingBy(dispute.investigatingByLabel)}
        </p>
      )}

      {dispute.description && (
        <p className="whitespace-pre-line break-words text-sm">
          {messages.description(dispute.description)}
        </p>
      )}

      <Button
        size="sm"
        variant="ghost"
        className="rounded-full px-2"
        onClick={onToggle}
        aria-expanded={open}
      >
        {open ? messages.close : messages.open}
      </Button>

      {open && detail === null && (
        <p className="text-xs text-text-subtle">{messages.loadingDetail}</p>
      )}

      {open && detail && <Investigation detail={detail} />}

      <Textarea
        value={note}
        onChange={(event) => setNote(event.target.value)}
        placeholder={messages.notePlaceholder}
        maxLength={NOTE_MAX}
        aria-label={messages.noteLabel}
      />

      {note.length > 0 && deciding && (
        <p className="text-xs text-destructive">{messages.noteTooShort(NOTE_MIN)}</p>
      )}

      <div className="flex flex-wrap gap-2 pt-1">
        <Button
          size="sm"
          className="rounded-full"
          disabled={busy || deciding}
          onClick={() => setConfirming("uphold")}
        >
          {messages.uphold}
        </Button>

        <Button
          size="sm"
          variant="outline"
          className="rounded-full"
          disabled={busy || deciding}
          onClick={() => setConfirming("reject")}
        >
          {messages.reject}
        </Button>

        {onInvestigate && (
          <Button
            size="sm"
            variant="ghost"
            className="rounded-full"
            disabled={pending}
            title={messages.investigateHint}
            onClick={() => onInvestigate(dispute.id)}
          >
            {messages.investigate}
          </Button>
        )}
      </div>

      <ConfirmDialog
        open={confirming !== null}
        onOpenChange={(next) => {
          if (!next) setConfirming(null);
        }}
        title={confirming === "reject" ? messages.rejectConfirmTitle : messages.upholdConfirmTitle}
        description={
          confirming === "reject"
            ? messages.rejectConfirmBody(detail?.sender.username ?? detail?.sender.id ?? dispute.id)
            : messages.upholdConfirmBody(
                detail?.reversal.amountLabel ?? dispute.amountLabel,
                detail?.receiver.username ?? detail?.receiver.id ?? dispute.id,
              )
        }
        confirmLabel={messages.confirm}
        cancelLabel={messages.cancel}
        destructive={confirming === "reject"}
        pending={pending}
        onConfirm={confirm}
      />
    </li>
  );
}

function Investigation({ detail }: { detail: DisputeInvestigation }) {
  const messages = useMessages().disputesSection;

  return (
    <div className="space-y-3 rounded-xl border border-border-soft bg-surface p-3">
      <div className="grid gap-3 md:grid-cols-2">
        <PartyRow label={messages.sender} party={detail.sender} />
        <PartyRow label={messages.receiver} party={detail.receiver} />
      </div>

      <div className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-widest text-text-subtle">
          {messages.transferTitle}
        </p>

        <p className="text-sm">
          {messages.transferAmounts(
            detail.transfer.senderAmountLabel,
            detail.transfer.receiverAmountLabel,
          )}
        </p>

        {detail.transfer.message && (
          <p className="break-words text-sm">{messages.transferMessage(detail.transfer.message)}</p>
        )}

        <p className="text-xs text-text-subtle">
          {detail.transfer.feeLabel
            ? messages.transferFee(detail.transfer.feeLabel)
            : detail.transfer.feeExempt
              ? messages.transferFeeExempt
              : ""}
          {detail.transfer.feeReturned ? ` · ${messages.transferFeeReturned}` : ""}
          {detail.transfer.alreadyReversed ? ` · ${messages.transferReversed}` : ""}
        </p>
      </div>

      <div className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-widest text-text-subtle">
          {messages.reportTitle}
        </p>

        {detail.report ? (
          <p className="text-sm">
            {messages.reportLine(
              detail.report.reason,
              detail.report.status,
              detail.report.createdAtLabel,
            )}
          </p>
        ) : (
          <p className="text-sm text-destructive">{messages.reportMissing}</p>
        )}
      </div>

      <div className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-widest text-text-subtle">
          {messages.reversalTitle}
        </p>

        <p className="text-sm">
          {detail.reversal.frozen
            ? messages.reversalFrozen
            : detail.reversal.possible
              ? messages.reversalPossible(detail.reversal.amountLabel)
              : messages.reversalImpossible(
                  detail.reversal.receiverBalanceLabel,
                  detail.reversal.amountLabel,
                )}
        </p>

        {detail.reversal.feeToReturnLabel && (
          <p className="text-xs text-text-subtle">
            {messages.reversalFee(detail.reversal.feeToReturnLabel)}
          </p>
        )}
      </div>

      {detail.inconsistencies.length > 0 && (
        <div className="space-y-1 rounded-lg border border-destructive/40 p-2">
          <p className="text-xs font-semibold uppercase tracking-widest text-destructive">
            {messages.inconsistenciesTitle}
          </p>

          <ul className="list-disc space-y-1 pl-4 text-sm">
            {detail.inconsistencies.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>

          <p className="text-xs text-text-subtle">{messages.inconsistenciesNote}</p>
        </div>
      )}
    </div>
  );
}

function PartyRow({ label, party }: { label: string; party: DisputeParty }) {
  const messages = useMessages().disputesSection;

  return (
    <div className="space-y-1">
      <p className="text-xs font-semibold uppercase tracking-widest text-text-subtle">{label}</p>

      <p className="flex flex-wrap items-center gap-2 text-sm">
        {party.username ? `@${party.username}` : party.id}
        {party.restricted && <Badge variant="destructive">{messages.restricted}</Badge>}
        {!party.hasWallet && <Badge variant="outline">{messages.noWallet}</Badge>}
      </p>

      <p className="text-xs text-text-subtle">
        {messages.balance(party.balanceLabel, party.balanceLedgerLabel)}
      </p>

      <p className="text-xs text-text-subtle">
        {messages.history(
          party.contestationsOpened,
          party.contestationsReceived,
          party.contestationsUpheld,
          party.contestationsRejected,
          party.contestationsPending,
        )}
      </p>
    </div>
  );
}
