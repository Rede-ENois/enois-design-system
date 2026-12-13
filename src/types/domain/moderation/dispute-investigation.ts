import type { DisputeParty } from "./dispute-party.js";
import type { DisputeReportInfo } from "./dispute-report-info.js";
import type { DisputeReversal } from "./dispute-reversal.js";
import type { DisputeSummary } from "./dispute-summary.js";
import type { DisputeTransfer } from "./dispute-transfer.js";

/**
 * A investigação de UMA contestação: os fatos que o admin vê ao abrir o card. Tudo já vem
 * formatado pelo app — o design system só apresenta.
 *
 * `inconsistencies` são divergências OBJETIVAS entre registros, não veredito: ausência de
 * divergência não prova nada, e a decisão é sempre humana.
 */
export type DisputeInvestigation = {
  sender: DisputeParty;
  receiver: DisputeParty;
  transfer: DisputeTransfer;
  report?: DisputeReportInfo | null;
  senderDisputes: DisputeSummary[];
  receiverDisputes: DisputeSummary[];
  reversal: DisputeReversal;
  inconsistencies: string[];
};
