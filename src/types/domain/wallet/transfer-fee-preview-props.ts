import type { WalletTransferFee } from "./wallet-transfer-fee.js";

export type TransferFeePreviewProps = {
  /** `undefined` enquanto o valor ainda não é válido ou a prévia está carregando. */
  fee?: WalletTransferFee | null;
  loading?: boolean;
  error?: boolean;
  className?: string;
};
