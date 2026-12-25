import type { ReactNode } from "react";

import {
  Baby,
  Bell,
  ChevronRight,
  EyeOff,
  Flag,
  Heart,
  HeartPulse,
  KeyRound,
  Link2,
  type LucideIcon,
  Mail,
  Palette,
  Puzzle,
  Rss,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  Trash2,
  UserCog,
  VolumeX,
} from "lucide-react";

import { cn } from "../../lib/utils.js";
import { useMessages } from "../../messages/messages-context.js";
import type { AccountSettingsProps } from "../../types/domain/account/account-settings-props.js";
import { AppLink } from "../../ui/app-link.js";
import { PageHeader } from "../../ui/page-header.js";
import { Switch } from "../../ui/switch.js";

const ROW_CLASS =
  "flex min-h-14 w-full min-w-0 items-center gap-3.5 px-4 py-3 text-left text-[15px] font-semibold text-text-strong transition hover:bg-surface-2 focus-visible:bg-surface-2 focus-visible:outline-none [&>svg:first-child]:text-text-subtle";

/**
 * Account settings hub (issue #562): sign-in, privacy and moderation items, and account deletion
 * at the end, apart from the rest. Links come as hrefs; the dialogs stay with the app.
 */
export function AccountSettings({
  hrefs,
  onChangeEmail,
  onChangePassword,
  onOpenLinkedAccounts,
  onDeleteAccount,
  onOpenHealthyUsage,
  revealSensitiveMedia,
  onToggleRevealSensitiveMedia,
}: AccountSettingsProps) {
  const messages = useMessages().accountSettings;
  const comPreferenciaSpoiler =
    onToggleRevealSensitiveMedia != null && revealSensitiveMedia != null;

  return (
    <div className="mx-auto flex w-full max-w-2xl min-w-0 flex-col gap-4">
      <PageHeader title={messages.title} description={messages.description} icon={UserCog} />

      <Section title={messages.access}>
        <Row
          icon={Mail}
          label={messages.changeEmail}
          hint={messages.hints.changeEmail}
          onClick={onChangeEmail}
        />
        <Row
          icon={KeyRound}
          label={messages.changePassword}
          hint={messages.hints.changePassword}
          onClick={onChangePassword}
        />
        {hrefs.appearance && (
          <Row
            icon={Palette}
            label={messages.appearance}
            hint={messages.hints.appearance}
            href={hrefs.appearance}
          />
        )}
        {hrefs.linkedGames && (
          <Row
            icon={Puzzle}
            label={messages.linkedGames}
            hint={messages.hints.linkedGames}
            href={hrefs.linkedGames}
          />
        )}
        <Row
          icon={Link2}
          label={messages.linkedAccounts}
          hint={messages.hints.linkedAccounts}
          onClick={onOpenLinkedAccounts}
        />
        <Row
          icon={ShieldCheck}
          label={messages.security}
          hint={messages.hints.security}
          href={hrefs.security}
        />
      </Section>

      <Section title={messages.privacy}>
        <Row
          icon={ShieldOff}
          label={messages.blockedUsers}
          hint={messages.hints.blockedUsers}
          href={hrefs.blockedUsers}
        />
        <Row
          icon={VolumeX}
          label={messages.mutedUsers}
          hint={messages.hints.mutedUsers}
          href={hrefs.mutedUsers}
          hidden={!hrefs.mutedUsers}
        />
        <Row
          icon={Flag}
          label={messages.myReports}
          hint={messages.hints.myReports}
          href={hrefs.myReports}
        />
        <Row
          icon={ShieldAlert}
          label={messages.sanctions}
          hint={messages.hints.sanctions}
          href={hrefs.sanctions}
        />
        {hrefs.guardian && (
          <Row
            icon={Baby}
            label={messages.guardian}
            hint={messages.hints.guardian}
            href={hrefs.guardian}
          />
        )}
      </Section>

      {(hrefs.notificationPreferences ||
        hrefs.feedPreferences ||
        onOpenHealthyUsage ||
        comPreferenciaSpoiler) && (
        <Section title={messages.preferences}>
          {hrefs.notificationPreferences && (
            <Row
              icon={Bell}
              label={messages.notificationPreferences}
              hint={messages.hints.notificationPreferences}
              href={hrefs.notificationPreferences}
            />
          )}
          {hrefs.feedPreferences && (
            <Row
              icon={Rss}
              label={messages.feedPreferences}
              hint={messages.hints.feedPreferences}
              href={hrefs.feedPreferences}
            />
          )}
          {onOpenHealthyUsage && (
            <Row
              icon={HeartPulse}
              label={messages.healthyUsage}
              hint={messages.hints.healthyUsage}
              onClick={onOpenHealthyUsage}
            />
          )}
          {comPreferenciaSpoiler && (
            <ToggleRow
              icon={EyeOff}
              label={messages.revealSensitiveMedia}
              hint={messages.revealSensitiveMediaHint}
              checked={revealSensitiveMedia}
              onToggle={onToggleRevealSensitiveMedia}
            />
          )}
        </Section>
      )}

      {hrefs.supportUs && (
        <Section title={messages.project}>
          <Row
            icon={Heart}
            label={messages.supportUs}
            hint={messages.hints.supportUs}
            href={hrefs.supportUs}
          />
        </Section>
      )}

      <Section title={messages.danger}>
        <Row
          icon={Trash2}
          label={messages.deleteAccount}
          hint={messages.hints.deleteAccount}
          onClick={onDeleteAccount}
          destructive
        />
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="min-w-0">
      <h2 className="px-2 pb-2 text-[13px] font-bold text-text-date">{title}</h2>

      <div className="divide-y divide-border-soft overflow-hidden rounded-3xl bg-surface-card shadow-[var(--shadow-table)]">
        {children}
      </div>
    </section>
  );
}

function Row({
  icon: Icon,
  label,
  hint,
  href,
  onClick,
  destructive = false,
  hidden = false,
}: {
  icon: LucideIcon;
  label: string;
  hint?: string;
  href?: string;
  onClick?: () => void;
  destructive?: boolean;
  hidden?: boolean;
}) {
  if (hidden) return null;

  const content = (
    <>
      <Icon aria-hidden className="h-5 w-5 shrink-0" />

      {/* A linha diz o que faz (duas linhas de texto em vez de um rótulo seco): sem isso, "Uso
          saudável" ou "Penalidades" só se entendiam abrindo. O `truncate` continua só no rótulo. */}
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate">{label}</span>

        {hint && (
          <span
            className={cn(
              "text-[13px] font-normal",
              destructive ? "text-destructive/80" : "text-text-subtle",
            )}
          >
            {hint}
          </span>
        )}
      </span>

      <ChevronRight className="h-4 w-4 shrink-0 text-text-subtle" aria-hidden />
    </>
  );
  const className = cn(ROW_CLASS, destructive && "text-destructive hover:text-destructive");

  return href ? (
    <AppLink href={href} className={className}>
      {content}
    </AppLink>
  ) : (
    <button type="button" onClick={onClick} className={className}>
      {content}
    </button>
  );
}

/** Linha de preferência com interruptor: o estado e a persistência são de quem renderiza. */
function ToggleRow({
  icon: Icon,
  label,
  hint,
  checked,
  onToggle,
}: {
  icon: LucideIcon;
  label: string;
  hint: string;
  checked: boolean;
  onToggle: (value: boolean) => void;
}) {
  return (
    <div className="flex w-full items-start gap-3.5 px-4 py-3 text-left">
      <Icon aria-hidden className="mt-1 h-5 w-5 shrink-0 text-text-subtle" />

      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-[15px] font-semibold text-text-strong">{label}</span>

        <span className="text-[13px] font-normal text-text-subtle">{hint}</span>
      </span>

      <Switch checked={checked} onCheckedChange={onToggle} aria-label={label} />
    </div>
  );
}
