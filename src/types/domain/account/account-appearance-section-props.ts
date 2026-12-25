import type { ReactNode } from "react";

import type { AppearancePanelProps } from "../appearance/appearance-panel-props.js";
import type { ProfileLookPanelProps } from "../appearance/profile-look-panel-props.js";

/**
 * Seção que a página de "Aparência e personalização" mostra. Cada uma recebe o conteúdo pronto
 * (o miolo de um diálogo, o painel do app) e a página só empilha, com título e dica.
 */
export type AccountAppearanceSectionProps = {
  /** Tema e cores do app (o mesmo miolo do `AppearanceDialog`). */
  appTheme?: AppearancePanelProps & {
    /** Botão "Restaurar original" no fim da seção; sem ele a seção fica só com os controles. */
    onReset?: () => void;
  };
  /** Aparência do perfil (o mesmo miolo do `ProfileLookDialog`), com Identidade e Itens. */
  profileLook?: ProfileLookPanelProps;
  /**
   * Uso saudável e personalização (o mesmo miolo do `HealthyUsageDialog`): o painel pronto de
   * quem chama, porque o BATATA e as preferências de conta vivem no app.
   */
  wellbeing?: ReactNode;
  /** Avisos e notificações: o painel de preferências já montado pelo app. */
  notifications?: ReactNode;
  /** Privacidade: a chave de revelar mídia sensível vive no aparelho de quem renderiza. */
  privacy?: {
    revealSensitiveMedia: boolean;
    onToggleRevealSensitiveMedia: (revealed: boolean) => void;
  };
};
