import { useState } from "react";

import type { Meta, StoryObj } from "@storybook/react-vite";

import { AccountAppearance } from "./account-appearance.js";
import { AccountMenu } from "./account-menu.js";
import { AccountSettings } from "./account-settings.js";
import { AgeGate } from "./age-gate.js";
import { BlockUserDialog } from "./block-user-dialog.js";
import { ChangeEmailDialog } from "./change-email-dialog.js";
import { ChangePasswordDialog } from "./change-password-dialog.js";
import { DeleteAccountDialog } from "./delete-account-dialog.js";
import { LinkedAccountsDialog } from "./linked-accounts-dialog.js";
import { LinkedInSyncPrompt } from "./linkedin-sync-prompt.js";

const meta: Meta = {
  title: "Domain/Account",
};

export default meta;

const hrefs = {
  profile: "#",
  wallet: "#",
  account: "#",
  support: "#",
};

export const Menu: StoryObj = {
  render: function MenuStory() {
    const [open, setOpen] = useState(true);

    return (
      <div className="flex justify-end">
        <AccountMenu
          profile={{ name: "Ana Souza", username: "anasouza", avatar: null }}
          hrefs={{ ...hrefs, moderator: "#" }}
          open={open}
          onOpenChange={setOpen}
          walletLabel="1.240 faíscas"
          onLogout={() => {}}
          loggingOut={false}
        />
      </div>
    );
  },
};

/** Saldo grande: o rótulo "Carteira" continua inteiro e é o valor que trunca (issue #170). */
export const MenuLongWalletBalance: StoryObj = {
  render: function MenuLongWalletStory() {
    const [open, setOpen] = useState(true);

    return (
      <div className="flex justify-end">
        <AccountMenu
          profile={{ name: "Ana Souza", username: "anasouza", avatar: null }}
          hrefs={{ ...hrefs, moderator: "#" }}
          open={open}
          onOpenChange={setOpen}
          walletLabel="1.240.000.000 faíscas 999 fagulhas"
          onLogout={() => {}}
          loggingOut={false}
        />
      </div>
    );
  },
};

export const Settings: StoryObj = {
  render: () => (
    <AccountSettings
      hrefs={{
        security: "#",
        blockedUsers: "#",
        myReports: "#",
        sanctions: "#",
        mutedUsers: "#",
        notificationPreferences: "#",
        feedPreferences: "#",
        supportUs: "#",
        linkedGames: "#",
        appearance: "#",
      }}
      onChangeEmail={() => {}}
      onChangePassword={() => {}}
      onOpenLinkedAccounts={() => {}}
      onDeleteAccount={() => {}}
      onOpenHealthyUsage={() => {}}
    />
  ),
};

const ageGateBase = {
  open: true,
  onClose: () => {},
  minDate: "1906-01-01",
  maxDate: "2026-10-26",
  error: null,
  declaring: false,
  inviting: false,
  checking: false,
  onSubmitDate: () => {},
  onSubmitInvite: () => {},
  onCheckAgain: () => {},
};

export const AgeGateDate: StoryObj = {
  render: () => <AgeGate {...ageGateBase} mode="date" inviteSentTo={null} />,
};

export const AgeGateParental: StoryObj = {
  render: () => <AgeGate {...ageGateBase} mode="parental" inviteSentTo={null} />,
};

export const AgeGateInviteSent: StoryObj = {
  render: () => <AgeGate {...ageGateBase} mode="parental" inviteSentTo="mae@example.com" />,
};

export const ChangeEmail: StoryObj = {
  render: () => (
    <ChangeEmailDialog
      open
      onOpenChange={() => {}}
      currentEmail="ana@example.com"
      onSubmit={() => {}}
    />
  ),
};

export const ChangeEmailDone: StoryObj = {
  render: () => (
    <ChangeEmailDialog
      open
      done
      onOpenChange={() => {}}
      currentEmail="ana@example.com"
      onSubmit={() => {}}
    />
  ),
};

export const ChangePassword: StoryObj = {
  render: () => (
    <ChangePasswordDialog open onOpenChange={() => {}} hasPassword onSubmit={() => {}} />
  ),
};

export const CreatePassword: StoryObj = {
  render: () => (
    <ChangePasswordDialog open onOpenChange={() => {}} hasPassword={false} onSubmit={() => {}} />
  ),
};

export const DeleteAccount: StoryObj = {
  render: () => <DeleteAccountDialog open onOpenChange={() => {}} onSubmit={() => {}} />,
};

export const LinkedAccounts: StoryObj = {
  render: () => (
    <LinkedAccountsDialog
      open
      onOpenChange={() => {}}
      providers={[
        {
          provider: "GOOGLE",
          label: "Google",
          current: { email: "ana@example.com" },
          linkable: true,
        },
        { provider: "LINKEDIN", label: "LinkedIn", current: { email: null }, linkable: true },
        { provider: "GITHUB", label: "GitHub", current: null, linkable: true },
      ]}
      onLink={() => {}}
      onUnlink={() => {}}
      linkedinSync={{ postSync: true, canPost: false, reason: null, lastShareStatus: "HTTP_403" }}
      onSyncChange={() => {}}
      onReconnect={() => {}}
    />
  ),
};

export const LinkedInSync: StoryObj = {
  render: () => (
    <LinkedInSyncPrompt
      notReady={false}
      serverKeyMissing={false}
      onClose={() => {}}
      onAnswer={() => {}}
    />
  ),
};

export const BlockUser: StoryObj = {
  render: function BlockUserStory() {
    const [open, setOpen] = useState(false);
    return (
      <BlockUserDialog
        name="Ana Souza"
        blocked={false}
        open={open}
        onOpenChange={setOpen}
        onCancel={() => setOpen(false)}
        onConfirm={() => setOpen(false)}
      />
    );
  },
};

/** Página única de "Aparência e personalização": o tema do app, a vitrine, bem-estar, avisos e privacidade. */
export const Appearance: StoryObj = {
  render: () => (
    <AccountAppearance
      backHref="#"
      appTheme={{
        mode: "light",
        onModeChange: () => {},
        settings: {
          accent: { hue: 262, chroma: 0.16, lightness: 0.5 },
          background: { hue: 262, chroma: 0.02 },
        },
        onSettingsChange: () => {},
        collectionId: null,
        activeCollection: null,
        onCollectionSelect: () => {},
        onCollectionPreview: () => {},
        widgetBackground: null,
        onWidgetBackgroundChange: () => {},
        pageBackground: null,
        onPageBackgroundChange: () => {},
        onExport: () => {},
        onImport: () => {},
        fileStatus: null,
        onSell: () => {},
        onReset: () => {},
      }}
      profileLook={{
        value: {
          social: {
            theme: null,
            font: null,
            header: null,
            borders: null,
            decoration: null,
            accent: null,
            textures: null,
          },
          professional: {
            theme: null,
            font: null,
            header: null,
            borders: null,
            decoration: null,
            accent: null,
            textures: null,
          },
        },
        onSave: () => {},
      }}
      wellbeing={
        <p className="text-sm text-muted-foreground">
          Uso saudável e personalização do app aparecem aqui.
        </p>
      }
      notifications={
        <p className="text-sm text-muted-foreground">Avisos e notificações do app aparecem aqui.</p>
      }
      privacy={{ revealSensitiveMedia: false, onToggleRevealSensitiveMedia: () => {} }}
    />
  ),
};
