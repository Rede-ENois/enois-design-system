import {
  BookOpen,
  Briefcase,
  CircleCheck,
  FileText,
  MoreHorizontal,
  Pin,
  PinOff,
  Repeat2,
  X,
} from "lucide-react";

import { useAdapters } from "../../adapters/adapters-context.js";
import { inlineMediaIds } from "../../lib/rich-text/inline-media.js";
import { hideExternalPageUrls } from "../../lib/shared-links.js";
import { cn } from "../../lib/utils.js";
import { useMessages } from "../../messages/messages-context.js";
import type { PostCardProps } from "../../types/domain/post/post-card-props.js";
import { AppLink } from "../../ui/app-link.js";
import { Badge } from "../../ui/badge.js";
import { UserAvatar } from "../avatar/user-avatar.js";

import { AuthorInfo } from "./author-info.js";
import { EphemeralExpiryBadge } from "./ephemeral-expiry-badge.js";
import { LinkPreviews } from "./media/link-previews.js";
import { SpoilerMedia } from "./media/spoiler-media.js";
import { PostOwnerMenu } from "./post-owner-menu.js";
import { postSeal } from "./post-seals.js";
import { POST_TYPE_META } from "./post-type-meta.js";

/**
 * Posts acima disso entram compactados na LISTA: o corte é por linhas (8) e o "Ler mais" abre o
 * post inteiro. Na página do post o card é o post (`fullPost`), então não corta nem mostra o link.
 */
const POST_COMPACT_THRESHOLD = 400;

/**
 * O corte do texto compactado: 8 linhas do `leading-relaxed` (1.625) do próprio bloco.
 *
 * Não é `line-clamp-8`: o `-webkit-line-clamp` deixa de cortar no Chrome quando o bloco tem um
 * filho com rolagem horizontal (o `overflow-x-auto` do código), e o post inteiro virava páginas de
 * rolagem no feed. Uma caixa flex de altura máxima corta igual, com ou sem rolagem dentro; os
 * filhos não encolhem (`shrink-0` no flex, `basis-auto`), então o corte é exatamente em 8 linhas.
 */
const POST_COMPACT_CLIP_CLASS =
  "flex max-h-[calc(8*1.625em)] min-h-0 flex-col overflow-hidden [&>*]:shrink-0";

/**
 * The post card: context, author, badges, seals, text, media, page, reactions, tags and the actions row.
 */
export function PostCard({
  post,
  hrefs,
  timeLabel,
  editedTimeLabel,
  topicLabel,
  anchored = false,
  fullPost = false,
  virtualized = false,
  pinned = false,
  onTogglePin,
  pinPending = false,
  isOwner,
  onEdit,
  onDelete,
  seals,
  mySeals,
  onShowSeals,
  onFollowCommunity,
  followPending,
  authorHeadline,
  authorBio,
  authorConnectionDegree,
  onFollowAuthor,
  followAuthorPending,
  isFollowingAuthor,
  socialContext,
  onDismiss,
  onOptionsClick,
  onOpenPost,
  autoplayLinks = false,
  pageHtml,
  pageLoading = false,
  mediaSpoiler = false,
  page,
  portfolio,
  poll,
  reactionsSummary,
  notes,
  actions,
  ownerDialogs,
  comments,
  renderRichText,
  renderMediaGrid,
  renderAuthorTrigger,
  renderLinkPreview,
}: PostCardProps) {
  const messages = useMessages().postCard;
  const sealLabels = useMessages().postSeals;
  const { isOwnMediaUrl } = useAdapters();
  const metaType = POST_TYPE_META[post.type] ? post.type : "INSIGHT";
  const meta = POST_TYPE_META[metaType];
  // Só corta em lista: na página do post o texto inteiro é o conteúdo da página.
  const isCompact = !fullPost && post.content.length > POST_COMPACT_THRESHOLD;
  const visibleContent = hideExternalPageUrls(post.content, isOwnMediaUrl);

  const resolvedSocialContext = socialContext ?? post.socialContext;

  return (
    <article
      id={anchored ? `feed-post-${post.id}` : undefined}
      tabIndex={anchored ? -1 : undefined}
      className={`min-w-0 bg-surface-card p-4 shadow-[var(--shadow-table)] transition sm:p-5 ${
        post.pageHtml ? "rounded-none" : "overflow-hidden rounded-2xl sm:rounded-3xl"
      } ${
        !fullPost && !virtualized && post.type !== "PAGE"
          ? "[contain-intrinsic-size:auto_360px] [content-visibility:auto]"
          : ""
      }`}
    >
      {/* 1. Contexto Social (Opcional): no topo com avatar pequeno + texto + botões ... e X + linha divisória */}
      {resolvedSocialContext ? (
        <div className="mb-3 flex items-center justify-between gap-2 border-b border-border-soft/60 pb-2.5 text-xs text-text-subtle">
          <div className="flex min-w-0 items-center gap-2">
            {resolvedSocialContext.avatar && (
              <UserAvatar
                src={resolvedSocialContext.avatar}
                alt=""
                className="h-5 w-5 shrink-0 rounded-full"
              />
            )}
            {resolvedSocialContext.href ? (
              <AppLink
                href={resolvedSocialContext.href}
                className="truncate font-medium text-text-subtle transition hover:text-text-strong hover:underline"
              >
                {resolvedSocialContext.text}
              </AppLink>
            ) : (
              <span className="truncate font-medium text-text-subtle">
                {resolvedSocialContext.text}
              </span>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1">
            {onOptionsClick && (
              <button
                type="button"
                onClick={onOptionsClick}
                className="rounded-full p-1 text-text-subtle transition hover:bg-surface-elevated hover:text-text-strong"
                aria-label="Mais opções"
              >
                <MoreHorizontal className="h-4 w-4" />
              </button>
            )}
            {onDismiss && (
              <button
                type="button"
                onClick={onDismiss}
                className="rounded-full p-1 text-text-subtle transition hover:bg-surface-elevated hover:text-text-strong"
                aria-label="Ocultar post"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      ) : post.repostedByName && !post.repostWithOpinion && hrefs.repostedBy ? (
        /* Repost puro: mostra quem repostou com mini avatar no topo */
        <div className="mb-3 flex items-center justify-between gap-2 border-b border-border-soft/60 pb-2 text-xs text-text-subtle">
          <AppLink
            href={hrefs.repostedBy}
            className="flex min-w-0 items-center gap-2 transition hover:text-primary"
          >
            <UserAvatar
              src={post.repostedByAvatar}
              alt={post.repostedByName}
              className="h-4 w-4 rounded-full"
            />
            <Repeat2 className="h-3 w-3 shrink-0" />

            <span className="min-w-0 truncate">{messages.repostedBy(post.repostedByName)}</span>
          </AppLink>

          <div className="flex shrink-0 items-center gap-1">
            {onOptionsClick && (
              <button
                type="button"
                onClick={onOptionsClick}
                className="rounded-full p-1 text-text-subtle transition hover:bg-surface-elevated hover:text-text-strong"
                aria-label="Mais opções"
              >
                <MoreHorizontal className="h-4 w-4" />
              </button>
            )}
            {onDismiss && (
              <button
                type="button"
                onClick={onDismiss}
                className="rounded-full p-1 text-text-subtle transition hover:bg-surface-elevated hover:text-text-strong"
                aria-label="Ocultar post"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      ) : null}

      {/* Repost legado (post-cópia, sem opinião): credito ao autor original.
          Repost com opinião: texto simples sem avatar/badge. */}
      {post.repostOf &&
        hrefs.repostOf &&
        !post.repostedByName &&
        !resolvedSocialContext &&
        (post.repostWithOpinion ? (
          <span className="mb-2 inline-flex items-center gap-1.5 text-xs text-text-subtle">
            <Repeat2 className="h-3.5 w-3.5" />
            {messages.repostedWithOpinion}
          </span>
        ) : (
          <AppLink
            href={hrefs.repostOf}
            className="mb-2 inline-flex items-center gap-1.5 text-xs text-text-subtle transition hover:text-primary"
          >
            {post.repostOfAvatar && (
              <UserAvatar
                src={post.repostOfAvatar}
                alt={post.repostOfAuthor}
                className="h-4 w-4 rounded-full"
              />
            )}
            <Repeat2 className="h-3.5 w-3.5" />

            <>{messages.repostedFrom(post.repostOfAuthor)}</>
          </AppLink>
        ))}

      {/* 2. Header do Autor + Ações de Menu */}
      <header className="flex flex-wrap items-start justify-between gap-3">
        <AuthorInfo
          authorName={post.authorName}
          authorStyle={post.authorStyle}
          authorContributor={post.authorContributor}
          authorHumanityVerified={post.authorHumanityVerified}
          authorBirthdayToday={post.authorBirthdayToday}
          authorBadge={post.authorBadge}
          authorBadges={post.authorBadges}
          authorAvatar={post.authorAvatar}
          authorAvatarFrame={post.authorAvatarFrame}
          authorHref={hrefs.author}
          renderAuthorTrigger={renderAuthorTrigger}
          timeLabel={timeLabel}
          community={
            post.community && hrefs.community
              ? { name: post.community.name, joined: post.community.joined, href: hrefs.community }
              : null
          }
          fallbackClassName={meta.classAvatar}
          onFollowCommunity={onFollowCommunity}
          followPending={followPending}
          authorHeadline={authorHeadline ?? post.authorHeadline}
          authorBio={authorBio ?? post.authorBio}
          authorConnectionDegree={authorConnectionDegree ?? post.authorConnectionDegree}
          onFollowAuthor={onFollowAuthor}
          followAuthorPending={followAuthorPending}
          isFollowingAuthor={isFollowingAuthor ?? post.isFollowingAuthor}
        />

        <div className="ml-auto flex flex-wrap items-center justify-end gap-1.5">
          {pinned && (
            <span className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2.5 py-1 text-xs font-medium text-primary">
              <Pin className="h-3 w-3" aria-hidden />

              <>{messages.pinned}</>
            </span>
          )}

          {onTogglePin && (
            <button
              type="button"
              onClick={onTogglePin}
              disabled={pinPending}
              title={pinned ? messages.unpin : messages.pin}
              aria-label={pinned ? messages.unpin : messages.pin}
              className="rounded-lg p-1.5 text-muted-foreground transition hover:bg-muted hover:text-primary disabled:opacity-50"
            >
              {pinned ? <PinOff className="h-4 w-4" /> : <Pin className="h-4 w-4" />}
            </button>
          )}

          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${meta.className}`}
          >
            {messages.types[metaType]}
          </span>

          {post.type === "QUESTION" &&
            (post.resolved ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-growth/10 px-2.5 py-1 text-xs font-medium text-growth">
                <CircleCheck className="h-3 w-3" aria-hidden />
                {messages.questionResolved}
              </span>
            ) : (
              <span className="inline-flex items-center rounded-full border border-border-soft px-2.5 py-1 text-xs font-medium text-text-subtle">
                {messages.questionOpen}
              </span>
            ))}

          {/* O assunto (categoria) do post fica ao lado do tipo, quando o autor classificou. */}
          {topicLabel && (
            <span
              className="inline-flex items-center rounded-full border border-border-soft px-2.5 py-1 text-xs font-medium text-text-subtle"
              title={messages.topic}
            >
              {topicLabel}
            </span>
          )}

          {(post.type === "MOMENT" || post.type === "INSTANTE") && post.expiresAt && (
            <EphemeralExpiryBadge type={post.type} expiresAt={post.expiresAt} />
          )}

          {/* Se não houver contexto social no topo, os botões ... e X ficam aqui */}
          {!resolvedSocialContext && !post.repostedByName && (
            <>
              {onOptionsClick && (
                <button
                  type="button"
                  onClick={onOptionsClick}
                  className="rounded-full p-1 text-text-subtle transition hover:bg-surface-elevated hover:text-text-strong"
                  aria-label="Mais opções"
                >
                  <MoreHorizontal className="h-4 w-4" />
                </button>
              )}
              {onDismiss && (
                <button
                  type="button"
                  onClick={onDismiss}
                  className="rounded-full p-1 text-text-subtle transition hover:bg-surface-elevated hover:text-text-strong"
                  aria-label="Ocultar post"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </>
          )}

          {isOwner && onEdit && onDelete && <PostOwnerMenu onEdit={onEdit} onDelete={onDelete} />}
        </div>
      </header>

      {/* Selos da comunidade: ficam no topo, acima do conteudo */}
      {seals && seals.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {seals.map((item) => {
            const seal = postSeal(item.seal);
            if (!seal) return null;
            const label = sealLabels[seal.labelKey];
            return (
              <button
                key={item.seal}
                type="button"
                onClick={onShowSeals}
                title={`${label} · ${messages.sealSeeWho}`}
                aria-label={`${label} · ${messages.sealSeeWho}`}
                className={cn(
                  "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium transition hover:border-primary/50",
                  seal.className,
                  mySeals.includes(item.seal) && "ring-1 ring-primary/60",
                )}
              >
                <seal.icon className="h-3 w-3" aria-hidden />

                <>{label}</>

                <span className="tabular-nums opacity-70">{item.count}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* 3. Corpo do Post: Texto da publicação ocupando a largura total disponível */}
      {visibleContent !== "" && (
        <div className="w-full">
          {renderRichText({
            content: visibleContent,
            mediaIds: post.mediaIds,
            mediaSpoiler,
            className: cn(
              "mt-3.5 sm:mt-4 w-full whitespace-pre-line break-words text-[15px] sm:text-base font-normal leading-relaxed text-text-strong",
              isCompact && POST_COMPACT_CLIP_CLASS,
            ),
          })}

          {isCompact && post.type !== "ARTICLE" && (
            <AppLink
              href={hrefs.post}
              onClick={onOpenPost}
              className="mt-1 inline-flex text-sm font-normal text-primary hover:underline"
            >
              <>{messages.readMore}</>
            </AppLink>
          )}
        </div>
      )}

      {/* Repost COM opinião: o texto acima é o comentário; aqui vai o post original citado. */}
      {post.repostWithOpinion && post.repostOf && hrefs.repostOf && (
        <div className="mt-3 rounded-xl border border-border-soft bg-surface-1 p-3">
          <AppLink
            href={hrefs.repostOf}
            className="inline-flex items-center gap-1.5 text-xs text-text-subtle transition hover:text-primary"
          >
            {post.repostOfAvatar && (
              <UserAvatar
                src={post.repostOfAvatar}
                alt={post.repostOfAuthor}
                className="h-4 w-4 rounded-full"
              />
            )}
            <Repeat2 className="h-3.5 w-3.5" />

            <>{messages.quotedFrom(post.repostOfAuthor)}</>
          </AppLink>

          {post.repostOfContent &&
            renderRichText({
              content: post.repostOfContent,
              mediaIds: [],
              mediaSpoiler: false,
              className:
                "mt-2 line-clamp-6 whitespace-pre-line break-words text-sm text-text-strong",
            })}

          {post.repostOfMediaIds && post.repostOfMediaIds.length > 0 && (
            <div className="mt-2">
              {renderMediaGrid({ mediaIds: post.repostOfMediaIds, compact: true, mediaSpoiler })}
            </div>
          )}

          <AppLink
            href={hrefs.repostOf}
            className="mt-2 inline-flex text-xs text-primary hover:underline"
          >
            {messages.viewOriginal}
          </AppLink>
        </div>
      )}

      {/* Blog */}
      {post.type === "BLOG" && hrefs.blog && (
        <AppLink
          href={hrefs.blog}
          className="mt-3 inline-flex items-center gap-1.5 text-sm font-normal text-primary hover:underline"
        >
          <BookOpen className="h-3.5 w-3.5" aria-hidden />

          <>{messages.readBlog}</>
        </AppLink>
      )}

      {/* Vitrine */}
      {post.type === "PORTFOLIO" && hrefs.portfolio && (
        <div className="mt-3 space-y-2">
          {portfolio}

          <AppLink
            href={hrefs.portfolio}
            className="inline-flex items-center gap-1.5 text-sm font-normal text-primary hover:underline"
          >
            <Briefcase className="h-3.5 w-3.5" aria-hidden />

            <>{messages.readPortfolio}</>
          </AppLink>
        </div>
      )}

      {/* Artigo */}
      {post.type === "ARTICLE" && (
        <AppLink
          href={hrefs.post}
          onClick={onOpenPost}
          className="mt-3 inline-flex items-center gap-1.5 text-sm font-normal text-primary hover:underline"
        >
          <FileText className="h-3.5 w-3.5" />

          <>{messages.readArticle}</>
        </AppLink>
      )}

      {post.editedAt && (
        <p className="mt-1 text-xs font-normal text-text-subtle">
          {messages.edited} {messages.editedTime(editedTimeLabel ?? "")}
        </p>
      )}

      {post.mediaIds.length > 0 && (
        <div className="mt-4">
          {renderMediaGrid({
            mediaIds: post.mediaIds.filter((id) => !inlineMediaIds(post.content).includes(id)),
            mediaSpoiler,
          })}
        </div>
      )}

      {pageHtml ? (
        <SpoilerMedia active={mediaSpoiler} label={messages.mediaSpoilerReveal}>
          {() => page}
        </SpoilerMedia>
      ) : pageLoading ? (
        <p className="mt-4 rounded-xl border border-dashed border-border-soft px-3 py-6 text-center text-xs font-normal text-text-subtle">
          {messages.pageLoading}
        </p>
      ) : null}

      {poll}
      {reactionsSummary}
      <LinkPreviews
        content={post.content}
        autoplay={autoplayLinks}
        renderLinkPreview={renderLinkPreview}
      />

      {post.tags.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-1.5">
          {post.tags.map((t) => (
            <Badge
              key={t}
              variant="secondary"
              className="rounded-full border border-border-soft bg-transparent font-normal text-text-subtle"
            >
              {messages.tag(t)}
            </Badge>
          ))}
        </div>
      )}

      {notes}

      {/* 4. Rodapé (Ações de Engajamento) */}
      {actions}

      {isOwner && ownerDialogs}

      {comments}
    </article>
  );
}
