import { useState } from "react";

import {
  FREE_PROFILE_NAME_THEMES,
  PROFILE_NAME_COLORS,
  PROFILE_NAME_FONTS,
  PROFILE_NAME_THEMES,
  profileNameFontFamily,
  profileNameTheme,
  profileNameThemePaint,
} from "../../lib/theme/profile-name-fonts.js";
import { cn } from "../../lib/utils.js";
import type { AppearanceNameStyleSelection } from "../../types/domain/appearance/appearance-name-style-selection.js";
import type { ProfileIdentitySectionProps } from "../../types/domain/appearance/profile-identity-section-props.js";
import type { ProfileNameFont } from "../../types/lib/theme/profile-name-font.js";
import type { ProfileNameTheme } from "../../types/lib/theme/profile-name-theme.js";

/** Onde o seletor de cor começa enquanto a tag ainda usa a cor primária. */
const CONTRIBUTOR_TAG_PICKER_START = "var(--primary)";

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
  const selectedNameColor = nameStyle.color ?? "#ff7a18";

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
            {FREE_PROFILE_NAME_THEMES.map((themeId) => {
              const definition = PROFILE_NAME_THEMES[themeId];
              const themeColors = profileNameThemePaint(themeId);
              const gradient = definition.colors.length > 1;
              return (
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
                    definition.className,
                  )}
                  style={{
                    fontFamily: profileNameFontFamily(definition.font),
                    ...(gradient
                      ? {
                          backgroundImage: themeColors,
                          WebkitBackgroundClip: "text",
                          backgroundClip: "text",
                          color: "transparent",
                        }
                      : { color: definition.colors[0] }),
                  }}
                >
                  {messages.nameStyleThemes[themeId]}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {Object.entries(PROFILE_NAME_FONTS).map(([font, family]) => {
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
                style={{ fontFamily: family }}
              >
                {messages.nameStyleFonts[fontId]}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {PROFILE_NAME_COLORS.map((color) => (
            <button
              key={color}
              type="button"
              aria-label={messages.nameStyleUseColor(color)}
              aria-pressed={selectedNameColor === color}
              onClick={() => updateNameStyle({ color })}
              className={cn(
                "h-8 w-8 rounded-full border-2 transition",
                selectedNameColor === color
                  ? "border-text-strong ring-2 ring-primary ring-offset-2 ring-offset-surface-card"
                  : "border-transparent",
              )}
              style={{ backgroundColor: color }}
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

          <p
            className={cn("mt-1 text-xl font-semibold", selectedNameThemeDefinition.className)}
            style={{
              fontFamily: profileNameFontFamily(selectedNameFont),
              ...(selectedNameThemeDefinition.colors.length > 1
                ? {
                    backgroundImage: profileNameThemePaint(selectedNameTheme, selectedNameColor),
                    WebkitBackgroundClip: "text",
                    backgroundClip: "text",
                    color: "transparent",
                  }
                : { color: selectedNameColor }),
            }}
          >
            {profileName ?? messages.nameStylePreviewName}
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
              <button
                key={color}
                type="button"
                aria-label={messages.nameStyleUseColor(color)}
                aria-pressed={contributorTagColor === color}
                onClick={() => onContributorTagColorChange(color)}
                className={cn(
                  "h-8 w-8 rounded-full border-2 transition",
                  contributorTagColor === color
                    ? "border-text-strong ring-2 ring-primary ring-offset-2 ring-offset-surface-card"
                    : "border-transparent",
                )}
                style={{ backgroundColor: color }}
              />
            ))}

            <label className="inline-flex items-center gap-2 rounded-full border border-border-soft bg-surface-1 px-3 py-1.5 text-xs text-text-subtle">
              {messages.nameStyleOtherColor}
              <input
                type="color"
                value={contributorTagColor ?? CONTRIBUTOR_TAG_PICKER_START}
                onChange={(event) => onContributorTagColorChange(event.target.value)}
                className="h-6 w-6 cursor-pointer rounded-full border-0 bg-transparent p-0"
              />
            </label>
          </div>

          <div className="rounded-xl border border-border-soft bg-surface-1 px-4 py-3">
            <p className="text-xs text-text-subtle">{messages.contributorTagPreview}</p>

            <span
              className="mt-1 inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium"
              style={{
                color: contributorTagColor ?? "var(--primary)",
                borderColor: contributorTagColor ?? "var(--primary)",
              }}
            >
              {messages.contributorTagLabel}
            </span>
          </div>
        </section>
      )}
    </>
  );
}
