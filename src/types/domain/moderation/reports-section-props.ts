import type { ModerationReportData } from "./moderation-report-data.js";
import type { ModerationReportVote } from "./moderation-report-vote.js";

export type ReportsSectionProps = {
  reports: ModerationReportData[];
  admin: boolean;
  loading: boolean;
  error: boolean;
  /** Bloqueia votos e nova tentativa enquanto a fila envia uma mutação. */
  pending: boolean;
  onRetry: () => void;
  onVote: (reportId: string, vote: ModerationReportVote) => void;
  /**
   * Punição imediata pedida pelo cartão "Punir agora"; resolve `true` no sucesso. Opcional: sem
   * ele o botão não aparece, para uma tela antiga não alcançar um backend que ainda não expõe a
   * operação. A autorização real continua no servidor.
   */
  onPenalize?: (reportId: string, reason: string) => Promise<boolean>;
};
