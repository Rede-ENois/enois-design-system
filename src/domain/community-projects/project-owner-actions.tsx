import { Pencil, Trash2 } from "lucide-react";

import { useMessages } from "../../messages/messages-context.js";
import type { ProjectOwnerActionsProps } from "../../types/domain/community-projects/project-owner-actions-props.js";
import { Button } from "../../ui/button.js";

/**
 * Ações do dono na página de um projeto da comunidade: editar e excluir. O visitante nunca vê
 * estes botões; o app monta a view só quando a API confirma `owned`.
 */
export function ProjectOwnerActions({ onEdit, onDelete }: ProjectOwnerActionsProps) {
  const messages = useMessages().projectOwnerActions;

  return (
    <section className="rounded-2xl border border-border-soft bg-surface-card p-4 sm:p-5">
      <h2 className="text-sm font-medium text-text-strong">{messages.title}</h2>

      <p className="mt-1 text-xs text-text-subtle">{messages.hint}</p>

      <div className="mt-3 flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="w-auto rounded-full gap-1.5"
          onClick={onEdit}
        >
          <Pencil className="h-3.5 w-3.5" aria-hidden />

          <>{messages.edit}</>
        </Button>

        <Button
          type="button"
          variant="outline"
          size="sm"
          className="w-auto rounded-full gap-1.5 text-destructive hover:text-destructive"
          onClick={onDelete}
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden />

          <>{messages.remove}</>
        </Button>
      </div>
    </section>
  );
}
