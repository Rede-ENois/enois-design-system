import { useState } from "react";

import { Send, UserMinus, UserPlus, Users } from "lucide-react";

import { useMessages } from "../../messages/messages-context.js";
import type { NetworkRedeInviteState } from "../../types/domain/network/network-rede-invite-state.js";
import type { NetworkRedeUser } from "../../types/domain/network/network-rede-user.js";
import type { RedeConnectionsSectionProps } from "../../types/domain/network/rede-connections-props.js";
import type { RedeLayoutProps } from "../../types/domain/network/rede-layout-props.js";
import type { RedeProfileRenderer } from "../../types/domain/network/rede-profile-renderer.js";
import type { RedeStatsProps } from "../../types/domain/network/rede-stats-props.js";
import type { RedeSuggestionsSectionProps } from "../../types/domain/network/rede-suggestions-props.js";
import { AppLink } from "../../ui/app-link.js";
import { Button } from "../../ui/button.js";
import { EmptyState } from "../../ui/empty-state.js";
import { LoadingState } from "../../ui/loading-state.js";
import { SearchField } from "../../ui/search-field.js";
import { UserAvatar } from "../avatar/user-avatar.js";
import { StyledName } from "../name/styled-name.js";

/** Conexões na primeira leva; o resto chega pelo "Carregar mais conexões". */
const CONNECTIONS_PAGE = 24;

/** Lowercase without accents, so "joao" finds "João". */
function fold(value: string): string {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

/**
 * A connection matches the term by name or by @username, the way the person types it: the "@" is
 * optional and case and accents do not count.
 */
function connectionMatches(
  user: Pick<NetworkRedeUser, "name" | "username">,
  term: string,
): boolean {
  const wanted = fold(term.trim()).replace(/^@/, "");
  if (!wanted) return true;
  return [user.name, user.username].some((value) => fold(value).includes(wanted));
}

function filterConnections(
  connections: readonly NetworkRedeUser[],
  term: string,
): NetworkRedeUser[] {
  return connections.filter((user) => connectionMatches(user, term));
}

function profileHref(username: string): string {
  return `/perfil/${encodeURIComponent(username)}`;
}

/** Layout vertical da página /rede. */
export function RedeLayout({ children }: RedeLayoutProps) {
  return <div className="space-y-6">{children}</div>;
}

/** Os dois contadores do topo da rede: conexões e convites esperando resposta. */
export function RedeStats({ connections, pendingRequests }: RedeStatsProps) {
  const messages = useMessages().rede;
  return (
    <div className="mt-5 grid grid-cols-2 gap-3">
      <Stat label={messages.stats.connections} value={String(connections)} />
      <Stat
        label={messages.stats.requests}
        value={String(pendingRequests)}
        highlight={pendingRequests > 0}
      />
    </div>
  );
}

/** Pessoas que a pessoa ainda pode conhecer, com o convite por card. */
export function RedeSuggestionsSection({
  suggestions,
  loading,
  inviteStates,
  onInvite,
  renderProfile,
}: RedeSuggestionsSectionProps) {
  const messages = useMessages().rede;
  return (
    <section aria-labelledby="network-suggestions-title">
      <div className="mb-3">
        <h2 id="network-suggestions-title" className="text-lg font-semibold">
          {messages.suggestionsTitle}
        </h2>

        <p className="text-sm text-muted-foreground">{messages.suggestionsDescription}</p>
      </div>

      {loading ? (
        <LoadingState />
      ) : suggestions.length === 0 ? (
        <p className="text-sm text-muted-foreground">{messages.suggestionsEmpty}</p>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {suggestions.map((user) => {
            const state: NetworkRedeInviteState | undefined = inviteStates[user.id];
            return (
              <PersonCard
                key={user.id}
                user={user}
                renderProfile={renderProfile}
                note={user.mutualConnections ? messages.mutual(user.mutualConnections) : null}
              >
                {state === "failed" && (
                  <p role="alert" className="mb-2 text-xs text-destructive">
                    {messages.connectFailed}
                  </p>
                )}

                <Button
                  className="w-full gap-1.5 rounded-full"
                  variant={state === "sent" ? "outline" : "default"}
                  disabled={state === "sending" || state === "sent"}
                  onClick={() => onInvite(user.id)}
                >
                  {state === "sent" ? (
                    <Send className="h-4 w-4" />
                  ) : (
                    <UserPlus className="h-4 w-4" />
                  )}

                  <>{state === "sent" ? messages.requested : messages.connect}</>
                </Button>
              </PersonCard>
            );
          })}
        </div>
      )}
    </section>
  );
}

/** Conexões da pessoa, com busca por nome ou @usuário e paginação sob pedido. */
export function RedeConnectionsSection({
  connections,
  onRemove,
  renderProfile,
}: RedeConnectionsSectionProps) {
  const messages = useMessages().rede;
  const [query, setQuery] = useState("");
  // A página só vale para o termo em que foi pedida: digitar volta à primeira leva sem efeito.
  const [page, setPage] = useState({ query: "", count: CONNECTIONS_PAGE });
  const term = query.trim();
  const filtered = filterConnections(connections, term);
  const shown = page.query === query ? page.count : CONNECTIONS_PAGE;
  const visible = filtered.slice(0, shown);
  const searching = term.length > 0;

  return (
    <section aria-labelledby="network-connections-title">
      <h2 id="network-connections-title" className="mb-3 text-lg font-semibold">
        {messages.connectionsTitle(connections.length)}
      </h2>

      {connections.length === 0 ? (
        <p className="text-sm text-muted-foreground">{messages.connectionsEmpty}</p>
      ) : (
        <>
          <div className="max-w-sm">
            <SearchField
              id="rede-busca-conexoes"
              value={query}
              onChange={setQuery}
              placeholder={messages.searchPlaceholder}
            />
          </div>

          {searching && filtered.length > 0 && (
            <p role="status" className="mt-2 text-xs text-muted-foreground">
              {messages.searchCount(filtered.length)}
            </p>
          )}

          {filtered.length === 0 ? (
            <EmptyState
              icon={Users}
              title={messages.searchEmptyTitle}
              description={messages.searchEmptyDescription}
            />
          ) : (
            <>
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {visible.map((user) => (
                  <PersonCard key={user.id} user={user} renderProfile={renderProfile}>
                    <Button
                      variant="outline"
                      className="w-full gap-1.5 rounded-full text-muted-foreground"
                      onClick={() => onRemove(user)}
                    >
                      <UserMinus className="h-4 w-4" />

                      <>{messages.remove}</>
                    </Button>
                  </PersonCard>
                ))}
              </div>

              {filtered.length > shown && (
                <div className="mt-4 flex flex-col items-center gap-2">
                  <p className="text-xs text-muted-foreground">
                    {messages.showing(shown, filtered.length)}
                  </p>

                  <Button
                    variant="outline"
                    className="rounded-full"
                    onClick={() => setPage({ query, count: shown + CONNECTIONS_PAGE })}
                  >
                    {messages.loadMore}
                  </Button>
                </div>
              )}
            </>
          )}
        </>
      )}
    </section>
  );
}

/** Desenha avatar e nome com o link de perfil padrão do design system, ou o slot do app. */
function ProfilePart({
  user,
  content,
  part,
  renderProfile,
}: {
  user: NetworkRedeUser;
  content: React.ReactNode;
  part: "avatar" | "name";
  renderProfile?: RedeProfileRenderer;
}) {
  if (renderProfile) return <>{renderProfile(user, content, part)}</>;
  const className =
    part === "avatar"
      ? "mx-auto block"
      : "mx-auto mt-3 block max-w-full break-words text-center font-semibold hover:underline";
  return (
    <AppLink href={profileHref(user.username)} className={className}>
      {content}
    </AppLink>
  );
}

function PersonCard({
  user,
  note,
  children,
  renderProfile,
}: {
  user: NetworkRedeUser;
  note?: string | null;
  children: React.ReactNode;
  renderProfile?: RedeProfileRenderer;
}) {
  return (
    <article className="surface-card min-w-0 overflow-hidden text-center">
      <div className="h-16 bg-[image:var(--gradient-soft)]" />

      <div className="-mt-10 min-w-0 px-5 pb-5">
        <ProfilePart
          user={user}
          part="avatar"
          renderProfile={renderProfile}
          content={
            <UserAvatar
              src={user.avatar}
              frame={user.avatarFrame}
              alt={user.name}
              className="mx-auto h-20 w-20 ring-4 ring-card"
            />
          }
        />
        <ProfilePart
          user={user}
          part="name"
          renderProfile={renderProfile}
          content={<StyledName name={user.name} style={user.nameStyle} />}
        />

        <p className="mt-1 line-clamp-2 min-h-[2.5rem] text-xs text-muted-foreground">
          {user.headline}
        </p>

        {/* The line is kept even empty, so the buttons of a row of cards line up. */}
        <p className="mt-2 min-h-4 text-xs text-primary">{note}</p>

        <div className="mt-4">{children}</div>
      </div>
    </article>
  );
}

function Stat({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div
      className={`rounded-xl border p-4 ${highlight ? "border-primary/30 bg-primary-soft" : "border-border bg-muted/40"}`}
    >
      <p className={`text-2xl font-semibold ${highlight ? "text-primary" : ""}`}>{value}</p>

      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}
