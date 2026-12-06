import { cn } from "../../lib/utils.js";
import { useMessages } from "../../messages/messages-context.js";
import type { TransferFeePreviewProps } from "../../types/domain/wallet/transfer-fee-preview-props.js";
import { Skeleton } from "../../ui/skeleton.js";

/**
 * A conta do envio ANTES de confirmar: o valor, a taxa, o total que sai da carteira e o que quem
 * recebe ganha. Quem paga a taxa é o remetente; quando a transferência está isenta, aparece o
 * motivo (franquia do mês, gorjeta pequena).
 */
export function TransferFeePreview({
  fee,
  loading = false,
  error = false,
  className,
}: TransferFeePreviewProps) {
  const messages = useMessages().transferFee;
  const shell = cn("rounded-xl border border-border-soft bg-surface-2 p-3 text-sm", className);

  if (loading) {
    return (
      <div role="status" className={cn(shell, "space-y-2")} aria-label={messages.loading}>
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-3/4" />
      </div>
    );
  }

  if (error) {
    return (
      <p role="alert" className={cn(shell, "text-xs leading-relaxed text-destructive")}>
        {messages.error}
      </p>
    );
  }

  if (!fee) return null;

  return (
    <dl className={cn(shell, "space-y-1.5")} aria-label={messages.title}>
      <div className="flex items-baseline justify-between gap-3">
        <dt className="text-text-subtle">{messages.amount}</dt>

        <dd className="tabular-nums text-text-strong">{fee.amountLabel}</dd>
      </div>

      <div className="flex items-baseline justify-between gap-3">
        <dt className="text-text-subtle">{messages.fee}</dt>

        <dd className={cn("tabular-nums", fee.exempt ? "text-growth" : "text-text-strong")}>
          {fee.exempt ? messages.exempt : fee.feeLabel}
        </dd>
      </div>

      {fee.exempt && fee.exemptReason && (
        <dd className="text-xs text-text-subtle">{fee.exemptReason}</dd>
      )}

      {!fee.exempt && fee.franchiseLeftLabel && (
        <dd className="text-xs text-text-subtle">
          {messages.franchiseLeft(fee.franchiseLeftLabel)}
        </dd>
      )}

      <div className="flex items-baseline justify-between gap-3 border-t border-border-soft pt-1.5">
        <dt className="font-medium text-text-strong">{messages.total}</dt>

        <dd className="font-semibold tabular-nums text-text-strong">{fee.totalLabel}</dd>
      </div>

      <div className="flex items-baseline justify-between gap-3">
        <dt className="text-text-subtle">{messages.received}</dt>

        <dd className="tabular-nums text-text-strong">{fee.receivedLabel}</dd>
      </div>
    </dl>
  );
}
