import { useState } from "react";

import {
  FREE_PROFILE_NAME_THEMES,
  PROFILE_NAME_COLORS,
  PROFILE_NAME_FONTS,
  PROFILE_NAME_THEMES,
  profileNameTheme,
} from "../../lib/theme/profile-name-fonts.js";
import { cn } from "../../lib/utils.js";
import type { AppearanceNameStyleSelection } from "../../types/domain/appearance/appearance-name-style-selection.js";
import type { ProfileIdentitySectionProps } from "../../types/domain/appearance/profile-identity-section-props.js";
import type { ProfileNameFont } from "../../types/lib/theme/profile-name-font.js";
import type { ProfileNameTheme } from "../../types/lib/theme/profile-name-theme.js";
import { NameSwatch } from "../name/name-swatch.js";
import { ProfileNamePreview } from "../name/profile-name-preview.js";

/**
 * Identidade do perfil: estilo do nome e cor da tag de contribuidor.
 *
 * Diferente do resto do diálogo de tema: estas escolhas acompanham o perfil e
 * todo mundo que o visita vê — por isso moram em "Aparência do perfil", não nas
 * cores deste aparelho.
 */
export function ProfileIdentitySection({
  messages,
  profileName,
  nameStyle,
  onNameStyleChange,
  contributorTagColor = null,
  onContributorTagColorChange,
}: ProfileIdentitySectionProps) {
  const selectedNameTheme: ProfileNameTheme = nameStyle.theme ?? "DEFAULT";
  const selectedNameThemeDefinition = profileNameTheme(selectedNameTheme);
  const selectedNameFont: ProfileNameFont = nameStyle.font ?? selectedNameThemeDefinition.font;
  const selectedNameColor = nameStyle.color ?? PROFILE_NAME_THEMES.DEFAULT.colors[0];

  const updateNameStyle = (
    patch: Partial<{
      theme: typeof selectedNameTheme;
      font: typeof selectedNameFont;
      color: string;
    }>,
  ) => {
    const nextTheme = patch.theme ?? selectedNameTheme;
    const nextThemeDefinition = profileNameTheme(nextTheme);
    onNameStyleChange({
      theme: nextTheme,
      font: patch.font ?? (patch.theme ? nextThemeDefinition.font : selectedNameFont),
      color: patch.color ?? (patch.theme ? nextThemeDefinition.colors[0] : selectedNameColor),
    });
  };

  return (
    <>
      <section className="space-y-3">
        <div className="space-y-0.5">
          <h3 className="text-xs font-medium text-text-strong">{messages.nameStyleTitle}</h3>

          <p className="text-xs font-normal text-text-subtle">{messages.nameStyleHint}</p>
        </div>

        <div className="space-y-2">
          <h4 className="text-xs font-medium text-text-strong">{messages.nameStyleThemesTitle}</h4>

          <p className="text-xs font-normal text-text-subtle">{messages.nameStyleThemesHint}</p>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {FREE_PROFILE_NAME_THEMES.map((themeId) => (
              <button
                key={themeId}
                type="button"
                onClick={() => updateNameStyle({ theme: themeId })}
                aria-pressed={selectedNameTheme === themeId}
                className={cn(
                  "rounded-xl border px-2 py-3 text-center text-sm transition",
                  selectedNameTheme === themeId
                    ? "border-primary bg-primary-soft text-primary"
                    : "border-border-soft bg-surface-1 text-text-subtle hover:border-primary/60 hover:text-text-strong",
                )}
              >
                <ProfileNamePreview theme={themeId} sample>
                  {messages.nameStyleThemes[themeId]}
                </ProfileNamePreview>
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {Object.keys(PROFILE_NAME_FONTS).map((font) => {
            const fontId = font as typeof selectedNameFont;
            return (
              <button
                key={font}
                type="button"
                onClick={() => updateNameStyle({ font: fontId })}
                aria-pressed={selectedNameFont === fontId}
                className={cn(
                  "rounded-xl border px-2 py-3 text-center text-xs transition",
                  selectedNameFont === fontId
                    ? "border-primary bg-primary-soft text-primary"
                    : "border-border-soft bg-surface-1 text-text-subtle hover:border-primary/60 hover:text-text-strong",
                )}
                data-name-font={fontId}
              >
                <ProfileNamePreview sample>{messages.nameStyleFonts[fontId]}</ProfileNamePreview>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {PROFILE_NAME_COLORS.map((color) => (
            <NameSwatch
              key={color}
              color={color}
              label={messages.nameStyleUseColor(color)}
              pressed={selectedNameColor === color}
              onSelect={(next) => updateNameStyle({ color: next })}
            />
          ))}
          <label className="inline-flex items-center gap-2 rounded-full border border-border-soft bg-surface-1 px-3 py-1.5 text-xs text-text-subtle">
            {messages.nameStyleOtherColor}
            <input
              type="color"
              value={selectedNameColor}
              onChange={(event) => updateNameStyle({ color: event.target.value })}
              className="h-6 w-6 cursor-pointer rounded-full border-0 bg-transparent p-0"
            />
          </label>
        </div>

        <div className="rounded-xl border border-border-soft bg-surface-1 px-4 py-3">
          <p className="text-xs text-text-subtle">{messages.nameStylePreview}</p>

          <p className="mt-1 text-xl font-semibold">
            <ProfileNamePreview
              theme={selectedNameTheme}
              font={selectedNameFont}
              color={nameStyle.color}
            >
              {profileName ?? messages.nameStylePreviewName}
            </ProfileNamePreview>
          </p>
        </div>
      </section>

      {onContributorTagColorChange && (
        <section className="space-y-3 border-t border-border-soft pt-4">
          <div className="space-y-0.5">
            <h3 className="text-xs font-medium text-text-strong">{messages.contributorTagTitle}</h3>

            <p className="text-xs font-normal text-text-subtle">{messages.contributorTagHint}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onContributorTagColorChange(null)}
              aria-pressed={contributorTagColor === null}
              className={cn(
                "rounded-full border px-3 py-1.5 text-xs transition",
                contributorTagColor === null
                  ? "border-primary bg-primary-soft text-primary"
                  : "border-border-soft bg-surface-1 text-text-subtle hover:border-primary/60 hover:text-text-strong",
              )}
            >
              {messages.contributorTagDefault}
            </button>

            {PROFILE_NAME_COLORS.map((color) => (
              <NameSwatch
                key={color}
                color={color}
                label={messages.nameStyleUseColor(color)}
                pressed={contributorTagColor === color}
                onSelect={onContributorTagColorChange}
              />
            ))}

            <label className="inline-flex items-center gap-2 rounded-full border border-border-soft bg-surface-1 px-3 py-1.5 text-xs text-text-subtle">
              {messages.nameStyleOtherColor}
              <input
                type="color"
                value={contributorTagColor ?? PROFILE_NAME_THEMES.DEFAULT.colors[0]}
                onChange={(event) => onContributorTagColorChange(event.target.value)}
                className="h-6 w-6 cursor-pointer rounded-full border-0 bg-transparent p-0"
              />
            </label>
          </div>

          <div className="rounded-xl border border-border-soft bg-surface-1 px-4 py-3">
            <p className="text-xs text-text-subtle">{messages.contributorTagPreview}</p>

            <span
              className="mt-1 inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium"
              style={{ "--profile-name-tag": contributorTagColor ?? "var(--primary)" }}
            >
              {messages.contributorTagLabel}
            </span>
          </div>
        </section>
      )}
    </>
  );
}
