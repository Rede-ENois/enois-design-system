import { profileNameTheme } from "../../lib/theme/profile-name-fonts.js";
import { cn } from "../../lib/utils.js";
import type { ProfileNamePreviewProps } from "../../types/domain/name/profile-name-preview-props.js";

import { StyledName } from "./styled-name.js";

/**
 * O nome desenhado como aparece no perfil, numa amostra da seção "Aparência do perfil": botão de
 * tema (fonte e cores do próprio tema) ou a prévia grande do tema com a fonte e a cor escolhidas.
 */
export function ProfileNamePreview({
  theme,
  font,
  color,
  sample = false,
  children,
}: ProfileNamePreviewProps) {
  const definition = profileNameTheme(theme);
  if (sample) {
    return (
      <StyledName
        name={children}
        style={{ theme, font: definition.font }}
        className={cn("profile-name-sample--sample", definition.className, "block")}
      />
    );
  }
  const onlyColor = !definition.paint && definition.colors.length <= 1;
  return (
    <StyledName
      name={children}
      style={{
        theme,
        font,
        color: onlyColor ? (color ?? definition.colors[0]) : color,
      }}
      className={cn("profile-name-sample--preview", definition.className)}
    />
  );
}
