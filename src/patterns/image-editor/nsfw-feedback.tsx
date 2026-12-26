import { AlertTriangle, GraduationCap } from "lucide-react";

import { cn } from "../../lib/utils.js";
import { useMessages } from "../../messages/messages-context.js";
import type { NsfwFeedbackProps } from "../../types/patterns/image-editor/nsfw-feedback-props.js";

export function NsfwFeedback({ message, onOpenConductLesson, className }: NsfwFeedbackProps) {
  const messages = useMessages().nsfwFeedback;
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col gap-2 rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive",
        className,
      )}
    >
      <div className="flex items-start gap-2">
        <AlertTriangle aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />

        <div className="min-w-0 space-y-1">
          <p className="font-semibold">{messages.title}</p>

          <p className="text-xs leading-relaxed">{message ?? messages.message}</p>
        </div>
      </div>
      {onOpenConductLesson ? (
        <button
          type="button"
          onClick={onOpenConductLesson}
          className="inline-flex w-fit items-center gap-1.5 rounded-full border border-destructive/30 px-3 py-1 text-xs font-medium transition-colors hover:bg-destructive/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <GraduationCap aria-hidden className="h-3.5 w-3.5" />

          <>{messages.lesson}</>
        </button>
      ) : null}
    </div>
  );
}
