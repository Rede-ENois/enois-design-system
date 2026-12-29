import { useEffect, useState } from "react";

import { FolderKanban, Globe, RefreshCw } from "lucide-react";

import { useAdapters } from "../../adapters/adapters-context.js";
import { useMessages } from "../../messages/messages-context.js";
import type { FeaturedProjectCardProps } from "../../types/domain/community-projects/featured-project-card-props.js";
import { AppLink } from "../../ui/app-link.js";
import { Button } from "../../ui/button.js";
import { Skeleton } from "../../ui/skeleton.js";

/**
 * "Projeto em destaque" no rail do feed: um projeto publicado, sorteado pelo servidor a cada
 * carregamento. Sem projeto elegível o card não aparece; carregando e falha têm estados discretos
 * dentro do próprio cartão. O app decide quando buscar (desktop, módulo ligado, fora do modo lite).
 */
export function FeaturedProjectCard({
  project,
  projectsHref,
  loading = false,
  error = false,
  onRetry,
}: FeaturedProjectCardProps) {
  const messages = useMessages().featuredProjectCard;
  const { resolveMediaUrl } = useAdapters();
  const [coverFailed, setCoverFailed] = useState(false);
  const cover = project?.cover ?? null;

  useEffect(() => {
    setCoverFailed(false);
  }, [cover]);

  if (loading) {
    return (
      <section className="rounded-2xl border border-border-soft bg-surface-card p-4">
        <h2 className="flex items-center gap-1.5 text-sm font-medium text-text-strong">
          <FolderKanban className="h-4 w-4 text-primary" aria-hidden />

          <>{messages.title}</>
        </h2>

        <div role="status" aria-label={messages.loading} className="mt-3 space-y-2">
          <Skeleton className="h-28 w-full rounded-xl" />
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="rounded-2xl border border-border-soft bg-surface-card p-4">
        <h2 className="flex items-center gap-1.5 text-sm font-medium text-text-strong">
          <FolderKanban className="h-4 w-4 text-primary" aria-hidden />

          <>{messages.title}</>
        </h2>

        <p className="mt-2 text-xs text-text-subtle">{messages.error}</p>

        {onRetry && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-2 w-auto rounded-full gap-1.5"
            onClick={onRetry}
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden />

            <>{messages.retry}</>
          </Button>
        )}
      </section>
    );
  }

  if (!project) return null;

  const coverSrc = project.cover ? resolveMediaUrl(project.cover) : undefined;
  const showCover = Boolean(coverSrc) && !coverFailed;

  return (
    <section className="rounded-2xl border border-border-soft bg-surface-card p-4">
      <h2 className="flex items-center gap-1.5 text-sm font-medium text-text-strong">
        <FolderKanban className="h-4 w-4 text-primary" aria-hidden />

        <>{messages.title}</>
      </h2>

      <AppLink
        href={project.href}
        className="group mt-3 block min-w-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {showCover ? (
          <img
            src={coverSrc}
            alt=""
            loading="lazy"
            onError={() => setCoverFailed(true)}
            className="h-32 w-full rounded-xl object-cover"
          />
        ) : (
          <div aria-hidden className="h-32 w-full rounded-xl bg-[image:var(--gradient-primary)]" />
        )}

        <div className="mt-3 min-w-0 space-y-1">
          {project.category && (
            <span className="inline-block max-w-full truncate rounded-full bg-primary-soft px-2 py-0.5 align-bottom text-xs font-semibold text-primary-text">
              {project.category}
            </span>
          )}

          <h3 className="line-clamp-2 break-words text-sm font-semibold text-text-strong group-hover:underline">
            {project.title}
          </h3>

          {project.summary && (
            <p className="line-clamp-3 break-words text-xs text-text-subtle">{project.summary}</p>
          )}

          {project.author && (
            <p className="truncate text-xs text-text-subtle">{messages.by(project.author)}</p>
          )}

          <span className="inline-flex items-center gap-1.5 pt-1 text-xs font-medium text-primary">
            <Globe className="h-3.5 w-3.5" aria-hidden />

            <>{messages.open}</>
          </span>
        </div>
      </AppLink>

      <AppLink
        href={projectsHref}
        className="mt-3 inline-flex items-center rounded-sm text-xs font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {messages.seeAll}
      </AppLink>
    </section>
  );
}
