import type { ReactNode } from "react";

import type { ProfileNameFont } from "../../lib/theme/profile-name-font.js";
import type { ProfileNameTheme } from "../../lib/theme/profile-name-theme.js";

export type ProfileNamePreviewProps = {
  theme?: ProfileNameTheme | null;
  font?: ProfileNameFont | null;
  color?: string | null;
  /** Botão de tema: mostra só o nome com a fonte e a cor do próprio tema. */
  sample?: boolean;
  children: ReactNode;
};
