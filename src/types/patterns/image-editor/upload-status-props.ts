import type { UploadPipelineState } from "./upload-pipeline-state.js";

export type UploadStatusProps = {
  state: UploadPipelineState;
  error?: string;
  onRetry?: () => void;
  className?: string;
};
