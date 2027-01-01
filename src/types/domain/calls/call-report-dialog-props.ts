import type { CallReportPerson } from "./call-report-person.js";
import type { CallReportReasonOption } from "./call-report-reason-option.js";
import type { CallReportValues } from "./call-report-values.js";

export type CallReportDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  people: CallReportPerson[];
  reasons: CallReportReasonOption[];
  defaultReportedUserId?: string | null;
  loadingPeople?: boolean;
  captureDataUrl?: string | null;
  capturePending?: boolean;
  pending?: boolean;
  error?: string | null;
  maxDescriptionLength?: number;
  onSubmit: (values: CallReportValues) => void;
};
