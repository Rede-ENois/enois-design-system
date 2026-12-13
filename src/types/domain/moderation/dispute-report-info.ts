/** A denúncia ligada à contestação (é por ela que quem recebeu é restringido no "procede"). */
export type DisputeReportInfo = {
  id: string;
  reason: string;
  status: string;
  createdAtLabel: string;
};
