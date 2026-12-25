import type { ReactNode } from "react";

import {
  ArrowLeft,
  Bell,
  EyeOff,
  HeartPulse,
  type LucideIcon,
  Palette,
  Sparkles,
  UserRound,
} from "lucide-react";

import { useMessages } from "../../messages/messages-context.js";
import type { AccountAppearanceProps } from "../../types/domain/account/account-appearance-props.js";
import { AppLink } from "../../ui/app-link.js";
import { PageHeader } from "../../ui/page-header.js";
import { Switch } from "../../ui/switch.js";
import { AppearanceResetButton } from "../appearance/appearance-panel.js";
import { AppearancePanel } from "../appearance/appearance-panel.js";
import { ProfileLookPanel } from "../appearance/profile-look-panel.js";

/**
 * Página única de "Aparência e personalização": o tema e as cores do app, a aparência da
 * vitrine, o uso saudável e a personalização, os avisos e a privacidade, um atrás do outro.
 *
 * Nasceu porque as customizações moravam em três lugares diferentes (o tema do app no menu do
 * perfil, a aparência do perfil num diálogo à parte e uso saudável dentro de Conta). Aqui cada
 * bloco reaproveita o mesmo miolo dos diálogos; nada deixa de existir, só ganha casa própria.
 */
export function AccountAppearance({
  backHref,
  appTheme,
  profileLook,
  wellbeing,
  notifications,
  privacy,
}: AccountAppearanceProps) {
  const messages = useMessages().accountAppearance;

  return (
    <div className="mx-auto flex w-full max-w-3xl min-w-0 flex-col gap-5">
      <nav>
        <AppLink
          href={backHref}
          className="inline-flex items-center gap-1.5 text-sm font-normal text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />

          <>{messages.back}</>
        </AppLink>
      </nav>

      <PageHeader title={messages.title} description={messages.description} icon={Sparkles} />

      <div className="flex flex-col gap-5" aria-label={messages.sectionsLabel}>
        {appTheme && (
          <Section icon={Palette} title={messages.appTheme} hint={messages.appThemeHint}>
            <AppearancePanel {...appTheme} />

            {appTheme.onReset && (
              <div className="flex justify-start border-t border-border-soft pt-3">
                <AppearanceResetButton onReset={appTheme.onReset} />
              </div>
            )}
          </Section>
        )}

        {profileLook && (
          <Section icon={UserRound} title={messages.profileLook} hint={messages.profileLookHint}>
            <ProfileLookPanel {...profileLook} />
          </Section>
        )}

        {wellbeing && (
          <Section icon={HeartPulse} title={messages.wellbeing} hint={messages.wellbeingHint}>
            {wellbeing}
          </Section>
        )}

        {notifications && (
          <Section icon={Bell} title={messages.notifications} hint={messages.notificationsHint}>
            {notifications}
          </Section>
        )}

        {privacy && (
          <Section icon={EyeOff} title={messages.privacy} hint={messages.privacyHint}>
            <div className="flex w-full items-start gap-3.5 px-1 py-1 text-left">
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="text-[15px] font-semibold text-text-strong">
                  {messages.revealSensitiveMedia}
                </span>

                <span className="text-[13px] font-normal text-text-subtle">
                  {messages.revealSensitiveMediaHint}
                </span>
              </span>

              <Switch
                checked={privacy.revealSensitiveMedia}
                onCheckedChange={privacy.onToggleRevealSensitiveMedia}
                aria-label={messages.revealSensitiveMedia}
              />
            </div>
          </Section>
        )}
      </div>
    </div>
  );
}

function Section({
  icon: Icon,
  title,
  hint,
  children,
}: {
  icon: LucideIcon;
  title: string;
  hint: string;
  children: ReactNode;
}) {
  return (
    <section className="min-w-0">
      <div className="flex items-start gap-2.5 px-2 pb-2">
        <Icon aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-primary" />

        <div className="min-w-0">
          <h2 className="text-[15px] font-bold text-text-strong">{title}</h2>

          <p className="text-[13px] font-normal text-text-subtle">{hint}</p>
        </div>
      </div>

      <div className="min-w-0 overflow-hidden rounded-3xl bg-surface-card p-3 shadow-[var(--shadow-table)] sm:p-4">
        {children}
      </div>
    </section>
  );
}
