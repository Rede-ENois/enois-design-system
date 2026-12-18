import { Briefcase, Eye, PenLine, Share2 } from "lucide-react";

import { useMessages } from "../../messages/messages-context.js";
import type { PortfolioCardProps } from "../../types/domain/portfolio-explore/portfolio-card-props.js";
import { Button } from "../../ui/button.js";
import { UserAvatar } from "../avatar/user-avatar.js";

import { PortfolioShareFeedback } from "./portfolio-share-feedback.js";

/**
 * O card de uma vitrine. Com a vitrine no ar, mostra quem publicou, o título e a primeira frase
 * da página, a data da publicação e as ações de abrir e compartilhar; sem ela, vira o convite para
 * montar a própria, que leva ao editor.
 */
export function PortfolioCard({
  card,
  editorHref,
  mine = false,
  onShare,
  shareStatus,
}: PortfolioCardProps) {
  const messages = useMessages().portfolioExplore;
  // O que a visita à vitrine trouxe completa o resumo do catálogo: a lista não manda a frase.
  const title = card ? (card.preview?.title ?? card.title) : null;
  const headline = card ? (card.preview?.headline ?? card.headline) : null;

  if (!card) {
    return (
      <article className="surface-card flex h-full flex-col gap-3 p-4">
        <p className="flex items-center gap-2 text-sm font-semibold text-text-strong">
          <Briefcase aria-hidden className="h-4 w-4" />

          <>{messages.mine}</>
        </p>

        <p className="line-clamp-2 text-sm font-normal text-muted-foreground">
          {messages.mineHeadline}
        </p>

        <a
          href={editorHref}
          className="mt-auto inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
        >
          <PenLine aria-hidden className="h-3.5 w-3.5" />

          <>{messages.editor}</>
        </a>
      </article>
    );
  }

  return (
    <article className="surface-card flex h-full flex-col gap-3 p-4">
      <div className="flex items-center gap-2">
        <UserAvatar src={card.avatarUrl} alt={card.name} className="h-9 w-9" />

        <p className="truncate text-sm font-semibold text-text-strong">
          {mine ? messages.mine : card.name}
        </p>
      </div>

      {title && (
        <p className="line-clamp-2 break-words text-base font-semibold text-text-strong">{title}</p>
      )}

      <p className="line-clamp-2 text-sm font-normal text-muted-foreground">
        {headline ?? messages.mineHeadline}
      </p>

      <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
        {card.publishedAt ? (
          <p className="text-xs font-normal text-text-subtle">
            {messages.publishedOn(card.publishedAt)}
          </p>
        ) : (
          <span />
        )}

        <div className="flex flex-wrap items-center gap-2">
          {onShare && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="rounded-full gap-1.5"
              onClick={onShare}
            >
              <Share2 className="h-3.5 w-3.5" aria-hidden />

              <>{messages.share}</>
            </Button>
          )}

          <a
            href={card.href}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
          >
            <Eye aria-hidden className="h-3.5 w-3.5" />

            <>{messages.open}</>
          </a>
        </div>
      </div>

      <PortfolioShareFeedback status={shareStatus} />
    </article>
  );
}
